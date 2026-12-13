import AVFoundation
import ExpoModulesCore
import Speech

public final class LunchVoiceModule: Module {
  private var active: Dictation?

  public func definition() -> ModuleDefinition {
    Name("LunchVoice")

    Function("isAvailable") {
      let status = SFSpeechRecognizer.authorizationStatus()
      return status != .denied && status != .restricted &&
        AVAudioSession.sharedInstance().recordPermission != .denied
    }

    AsyncFunction("listen") { (language: String, promise: Promise) in
      self.active?.finish()
      let session = Dictation(promise)
      self.active = session
      session.start(language)
    }.runOnQueue(.main)

    AsyncFunction("cancel") {
      self.active?.finish()
    }.runOnQueue(.main)

    OnAppEntersBackground { DispatchQueue.main.async { self.active?.finish() } }
    OnDestroy { DispatchQueue.main.async { self.active?.finish() } }
  }
}

private final class Dictation {
  private var pending: Promise?
  private let audio = AVAudioSession.sharedInstance()
  private var engine: AVAudioEngine?
  private var recognizer: SFSpeechRecognizer?
  private var task: SFSpeechRecognitionTask?
  private var silence: DispatchWorkItem?
  private var transcript = ""
  private var recording = false

  init(_ promise: Promise) { pending = promise }

  func start(_ language: String) {
    SFSpeechRecognizer.requestAuthorization { [weak self] status in
      DispatchQueue.main.async {
        guard let self, self.pending != nil else { return }
        guard status == .authorized else { return self.finish(error: "Speech permission denied") }
        self.audio.requestRecordPermission { [weak self] allowed in
          DispatchQueue.main.async {
            guard let self, self.pending != nil else { return }
            guard allowed else { return self.finish(error: "Microphone permission denied") }
            self.record(language)
          }
        }
      }
    }
  }

  private func record(_ language: String) {
    guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: language)), recognizer.isAvailable
    else { return finish(error: "Speech input unavailable") }
    self.recognizer = recognizer
    do {
      try audio.setCategory(.record, mode: .measurement)
      try audio.setActive(true)
      recording = true
      let engine = AVAudioEngine()
      let input = engine.inputNode
      let format = input.outputFormat(forBus: 0)
      guard format.sampleRate > 0, format.channelCount > 0 else {
        return finish(error: "No microphone available")
      }
      let request = SFSpeechAudioBufferRecognitionRequest()
      request.shouldReportPartialResults = true
      input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
        request.append(buffer)
      }
      self.engine = engine
      task = recognizer.recognitionTask(with: request) { [weak self] result, error in
        DispatchQueue.main.async {
          guard let self, self.pending != nil else { return }
          guard let result, error == nil else { return self.finish(error: "Speech not recognized") }
          self.transcript = result.bestTranscription.formattedString
          if result.isFinal { return self.submit() }
          // Some locales keep streaming partial results until the microphone stops.
          self.silence?.cancel()
          let silence = DispatchWorkItem { [weak self] in self?.submit() }
          self.silence = silence
          DispatchQueue.main.asyncAfter(deadline: .now() + 1.6, execute: silence)
        }
      }
      try engine.start()
      DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self] in self?.submit() }
    } catch {
      finish(error: "Could not start speech input")
    }
  }

  private func submit() {
    if transcript.isEmpty { finish(error: "Speech not recognized") }
    else { finish(text: transcript) }
  }

  func finish(text: String = "", error: String? = nil) {
    guard let promise = pending else { return }
    pending = nil
    silence?.cancel()
    engine?.stop()
    engine?.inputNode.removeTap(onBus: 0)
    engine = nil
    task?.cancel()
    task = nil
    recognizer = nil
    if recording { try? audio.setActive(false, options: .notifyOthersOnDeactivation) }
    if let error { promise.reject("ERR_VOICE", error) }
    else { promise.resolve(text) }
  }
}
