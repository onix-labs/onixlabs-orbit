// orbit-location: asks the Mac's own location service (CoreLocation) where this Mac is, once, and
// prints the answer as one line of JSON for Orbit's main process:
//   {"latitude":51.5,"longitude":-0.12,"accuracy":35}
//   {"error":"denied"}            the user (or macOS settings) refused Orbit the location
//   {"error":"unavailable"}       Location Services are off, or no fix could be had
//   {"error":"timeout"}           no answer in time
// It reads nothing else and sends nothing anywhere. macOS asks the user the first time, naming
// Orbit (the app this helper runs inside) and its NSLocationUsageDescription.
import CoreLocation
import Foundation

final class OneFix: NSObject, CLLocationManagerDelegate {
    private let manager: CLLocationManager = CLLocationManager()

    func start() {
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
        guard CLLocationManager.locationServicesEnabled() else {
            finish(["error": "unavailable"], code: 1)
            return
        }
        switch manager.authorizationStatus {
        case .denied, .restricted:
            finish(["error": "denied"], code: 1)
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        default:
            manager.startUpdatingLocation()
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .denied, .restricted:
            finish(["error": "denied"], code: 1)
        case .notDetermined:
            return
        default:
            manager.startUpdatingLocation()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let location = locations.last else {
            return
        }
        finish(
            [
                "latitude": location.coordinate.latitude,
                "longitude": location.coordinate.longitude,
                "accuracy": location.horizontalAccuracy,
            ],
            code: 0
        )
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        let denied: Bool = (error as? CLError)?.code == .denied
        finish(["error": denied ? "denied" : "unavailable"], code: 1)
    }

    func finish(_ answer: [String: Any], code: Int32) {
        manager.stopUpdatingLocation()
        if let data = try? JSONSerialization.data(withJSONObject: answer),
            let line = String(data: data, encoding: .utf8)
        {
            print(line)
        }
        exit(code)
    }
}

let fix: OneFix = OneFix()
fix.start()
DispatchQueue.main.asyncAfter(deadline: .now() + 20) {
    fix.finish(["error": "timeout"], code: 1)
}
RunLoop.main.run()
