Pod::Spec.new do |s|
  s.name           = 'LiveActivityStatus'
  s.version        = '1.0.0'
  s.summary        = 'Reports whether Live Activities can be started.'
  s.description    = 'Exposes ActivityAuthorizationInfo().areActivitiesEnabled to JS.'
  s.author         = ''
  s.homepage       = 'https://github.com/berenteb/indulasch-native'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
end
