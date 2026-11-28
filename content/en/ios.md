# JoySDK for iOS

Integrate JoySDK into iOS projects with Objective-C: Apple/Facebook/Google login, In-App Purchase (StoreKit), AppsFlyer tracking, Firebase Push & Crashlytics.

## Releases {#releases}

Get the latest SDK (`JoySDK.xcframework`, `Assets.bundle`) and release notes from **[Joy-iOS Releases](https://github.com/JoygameSDK/Joy-iOS/releases)**.

## Requirements {#requirements}

| Item | Value |
|---|---|
| Deployment target | iOS 11.0+ |
| Architecture | arm64 |
| Language | Objective-C |

Provided by the **Operations team**:

- `JoySDK.xcframework`, `Assets.bundle`, `GoogleService-Info.plist`
- `FacebookAppID`, `FacebookClientToken`, `AppsFlyerDevKey`, `AppsFlyerId`, `GIDClientID`, `ClientID`

> You must have approval to use In-App Purchase and App Tracking Transparency (ATT).

## 1. Add frameworks {#install}

Drag `JoySDK.xcframework` and `Assets.bundle` into your Xcode project, along with:

| Group | Frameworks |
|---|---|
| Facebook | `FBAEMKit`, `FBSDKCoreKit_Basics`, `FBSDKCoreKit`, `FBSDKLoginKit` |
| Firebase | `FirebaseAnalytics`, `FirebaseCore`, `FirebaseCoreDiagnostics`, `FirebaseCrashlytics`, `FirebaseInstallations`, `FirebaseMessaging`, … |
| AppsFlyer | `AppsFlyerLib` |
| System | `StoreKit`, `WebKit`, `AdSupport`, `AppTrackingTransparency`, `AuthenticationServices`, `Accelerate`, `SystemConfiguration`, `Security`, `CoreTelephony`, `UserNotifications` |

### Bridging Header

Add any Swift file → Xcode prompts to create a bridging header → click **Yes**. No Swift code is needed; just keep the file.

## 2. Info.plist {#plist}

```xml
<key>FacebookAppID</key>
<string>YOUR_FACEBOOK_APP_ID</string>
<key>FacebookClientToken</key>
<string>YOUR_FACEBOOK_CLIENT_TOKEN</string>
<key>FacebookDisplayName</key>
<string>YourAppName</string>
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>fbYOUR_FACEBOOK_APP_ID</string>
      <string>com.googleusercontent.apps.ggclient_id</string>
    </array>
  </dict>
</array>
<key>ClientID</key>
<string>APP_ClientID</string>
<key>AppsFlyerId</key>
<string>12345</string>
<key>AppsFlyerDevKey</key>
<string>abcxyz</string>
<key>GIDClientID</key>
<string>ggclient_id.apps.googleusercontent.com</string>
<key>GameAutoplay</key>
<false/>
<key>LSApplicationQueriesSchemes</key>
<array>
  <string>fbapi</string>
  <string>fbapi20130214</string>
  <string>fbapi20130410</string>
  <string>fbapi20130702</string>
  <string>fbapi20131010</string>
  <string>fbapi20131219</string>
  <string>fbapi20140410</string>
  <string>fbapi20140116</string>
  <string>fbapi20150313</string>
  <string>fbapi20150629</string>
  <string>fbapi20160328</string>
  <string>fbauth</string>
  <string>fb-messenger-share-api</string>
  <string>fbauth2</string>
  <string>fbshareextension</string>
</array>
<key>UIViewControllerBasedStatusBarAppearance</key>
<false/>
<key>NSMotionUsageDescription</key>
<string>This app needs to be able to access your motion use</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>This identifier will be used to deliver personalized ads to you.</string>
<key>NSUserTrackingUsageDescription</key>
<string>This identifier will be used to deliver personalized ads to you.</string>
```

> `NSUserTrackingUsageDescription` is required by Apple when using AppTrackingTransparency. The message appears in the system permission prompt on iOS 14.5+, so write it clearly.

## 3. AppDelegate {#appdelegate}

### Initialize SDK

You must call `initSdk:` before any other SDK method:

```objectivec
#import <JoySDK/JoySDK.h>

[[JoySDK instance] initSdk:^(NSString *status) {
    NSLog(@"SDK Init Status: %@", status);
}];
```

### Required methods

Lets the SDK manage sessions, push tokens, deeplinks and ATT permission requests:

```objectivec
@interface AppDelegate () <FIRMessagingDelegate, UNUserNotificationCenterDelegate>
@end

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions {
    [[JoySDK instance] applicationDelegate:self andApplication:application didFinishLaunchingWithOptions:launchOptions];
    return YES;
}

- (void)applicationDidBecomeActive:(UIApplication *)application {
    [[JoySDK instance] applicationDidBecomeActive:application];
}

- (BOOL)application:(UIApplication *)app openURL:(NSURL *)url options:(NSDictionary<UIApplicationOpenURLOptionsKey,id> *)options {
    return [[JoySDK instance] application:app openURL:url options:options];
}

- (void)application:(UIApplication *)application didRegisterForRemoteNotificationsWithDeviceToken:(NSData *)deviceToken {
    [[JoySDK instance] application:application didRegisterForRemoteNotificationsWithDeviceToken:deviceToken];
}

- (void)messaging:(FIRMessaging *)messaging didReceiveRegistrationToken:(NSString *)fcmToken {
    [[FirebaseManager sharedInstance] messaging:messaging didReceiveRegistrationToken:fcmToken];
}

@end
```

## 4. Authentication {#auth}

Flow: `initSdk:` → `setSdkDelegate:` → `showSignInView` → `loginSuccess` / `loginFail`.

### Set the delegate

```objectivec
@interface YourViewController () <NSDKDelegate>
@end

- (void)viewDidLoad {
    [super viewDidLoad];
    [[JoySDK instance] setSdkDelegate:self];
}
```

### Handle results

```objectivec
- (void)loginSuccess:(NSString *)userID
         andUserName:(NSString *)userName
             andName:(NSString *)name
      andAccessToken:(NSString *)access_token {
    // Login succeeded
}

- (void)loginFail:(NSString *)message {
    // Login failed
}
```

| Parameter | Description |
|---|---|
| `userID` | Unique user ID — the primary account ID for game login |
| `userName` | Username or nickname (optional, for display) |
| `name` | Display name |
| `access_token` | Session token — send to your game server for verification |

### Show sign-in UI

```objectivec
[[JoySDK instance] showSignInView];
```

### Receive SDK notifications

Register a listener for events the SDK sends to the game (e.g. when the player logs out):

```objectivec
[[JoySDK instance] setNotifyListener:^(NSString *type, NSDictionary *data) {
    if ([type isEqualToString:@"logout"]) {
        NSString *userId = data[@"userId"];
        // Log the player out of the game
    }
}];
```

> Call once, preferably right after `initSdk:`. The SDK keeps **one** listener only: a later call replaces the previous one; pass `nil` to remove it.

### Logout

Logs out of the SDK, sends a callback to the game and shows the login form again. The game must return the user to the login screen (outgame state).

```objectivec
[[JoySDK instance] logout];
```

### Delete account

Show the delete-account button only when `isSub` returns `YES`:

```objectivec
self.deleteAccountButton.hidden = ![JoySDK instance].isSub;

[[JoySDK instance] deleteAccount:^(NSString *code) {
    if ([code isEqualToString:@"success"]) {
        // Deleted → log out and update the UI
    } else {
        // Deletion failed
    }
}];
```

## 5. Verify user (server) {#verify}

Your game server verifies `access_token` with the JoyGames system. Use either a header **or** a query string:

```bash
# Header
curl -X GET "https://sdkapi.joygames.vn/internal/users/me" \
     -H "Authorization: ${accessToken}"

# Query string
curl -X GET "https://sdkapi.joygames.vn/internal/users/me?authorization=${accessToken}"
```

## 6. Phone verification {#fone-verify}

Triggers the phone number verification required by national regulations. It runs **non-blocking**: the game does not need to wait for the result. When the user completes verification, the SDK fires the callback.

> 📌 **When to call:** right after SDK initialization or after a successful login.

```objectivec
[[JoySDK instance] foneVerify:^{
    // User verified their phone number
}];
```

## 7. Maintenance {#maintenance}

Checks server availability before letting the user enter the game. This call is **blocking**:

- **Server closed:** the SDK shows a status popup with a countdown until reopening. The callback is not fired.
- **Server open:** the SDK fires the callback — put your enter-game logic there.

> 📌 **When to call:** when the user taps "Enter Game" after selecting a server. Do not call it earlier (e.g. at app launch or login).

```objectivec
[[JoySDK instance] maintenance:^{
    // Server is open — enter-game logic goes here
}];
```

## 8. In-App Purchase {#payment}

```objectivec
NProductObject *product = [NProductObject new];
product.productId = @"com.game.coin100";
product.productName = @"100 Coins";
product.amount = @"25000";
product.orderId = @"ORDER123";
product.serverId = @"S1";
product.roleId = @"R123";
product.extraInfo = @"promo=summer";

[[JoySDK instance] payment:product andCallback:^(NSString *code, NSString *message) {
    // code == @"1" → payment succeeded
    // code == @"0" → payment failed
    NSLog(@"payment code: %@ message: %@", code, message);
}];
```

> Item delivery is handled via **server-to-server callbacks**, not in the app.

| Field | Description |
|---|---|
| `productId` | IAP product ID in App Store Connect |
| `productName` | Product name |
| `orderId` | **Unique order ID** from your game server |
| `serverId` | Server ID (S1, S2…) |
| `roleId` | In-game character/role ID |
| `extraInfo` | Optional metadata |
| `amount` | Amount |

## 9. Tracking {#tracking}

```objectivec
[[JoySDK instance] createRole:@"role_001"];
[[JoySDK instance] tutorialCompleted];
[[JoySDK instance] purchaseCheckout];
[[JoySDK instance] paid:Paid_FIRST];
[[JoySDK instance] levelUp:10];
[[JoySDK instance] vipLevelUp:2];
[[JoySDK instance] retention:3];
[[JoySDK instance] joinGuild];
[[JoySDK instance] stageComplete];
[[JoySDK instance] stageComplete:5];

// Custom event
[[JoySDK instance] trackingEvent:@"event_name"];
[[JoySDK instance] trackingEvent:@"event_with_data"
                      withValues:@{@"character": @"Luffy", @"server": @"S1"}];
```

### G_PaidType

| Value | Description |
|---|---|
| `Paid_FIRST` | First payment / first gift package received |
| `Paid_WEEK` | First week card purchase |
| `Paid_MONTH` | First month card purchase |
| `Paid_BATTLE_PASS` | First Battle Pass purchase |

## 10. Web pages {#webpage}

| Type | Description |
|---|---|
| `PType_FBFanpage` | Open the Facebook fanpage |
| `PType_FBGroup` | Open the Facebook group |
| `PType_AppPage` | Open the app's store page |
| `PType_Review` | Show the in-app review dialog |

```objectivec
[JoySDK toPage:PType_AppPage andCompleted:^{
    NSLog(@"completed");
}];
```

## Notes {#notes}

- All configuration values (FacebookAppID, tokens, `GoogleService-Info.plist`) are provided by the Operations team.
- Firebase Analytics data may be delayed by 1–2 hours.
- IAP products on the App Store may take 24–48 hours to become available.
- A complete sample project is available in `ios-sample/sample`.
