import ActivityKit
import ExpoModulesCore

public class LiveActivityStatusModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LiveActivityStatus")

    // False on iPad, when the user disabled Live Activities for the app, or system-wide.
    Function("areActivitiesEnabled") { () -> Bool in
      ActivityAuthorizationInfo().areActivitiesEnabled
    }
  }
}
