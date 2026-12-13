Pod::Spec.new do |s|
  s.name = 'LunchVoice'
  s.version = '0.1.0'
  s.summary = 'Optional speech input for LunchLink'
  s.author = 'LunchLink'
  s.homepage = 'https://github.com/khingbob/lunch-link'
  s.source = { git: 'https://github.com/khingbob/lunch-link.git' }
  s.license = 'Proprietary'
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Speech', 'AVFoundation'
  s.source_files = '*.swift'
end
