# JoySDK cho iOS

Tích hợp JoySDK vào dự án iOS bằng Objective-C: đăng nhập Apple/Facebook/Google, In-App Purchase (StoreKit), tracking AppsFlyer, Firebase Push & Crashlytics.

## Bản phát hành {#releases}

Tải bản SDK mới nhất (`JoySDK.xcframework`, `Assets.bundle`) và xem ghi chú phát hành tại **[Joy-iOS Releases](https://github.com/JoygameSDK/Joy-iOS/releases)**.

## Yêu cầu {#requirements}

| Thành phần | Giá trị |
|---|---|
| Deployment target | iOS 11.0+ |
| Kiến trúc | arm64 |
| Ngôn ngữ | Objective-C |

Thông tin do **team Vận hành** cung cấp:

- `JoySDK.xcframework`, `Assets.bundle`, `GoogleService-Info.plist`
- `FacebookAppID`, `FacebookClientToken`, `AppsFlyerDevKey`, `AppsFlyerId`, `GIDClientID`, `ClientID`

> Cần được duyệt sử dụng In-App Purchase và App Tracking Transparency (ATT).

## 1. Thêm framework {#install}

Kéo `JoySDK.xcframework` và `Assets.bundle` vào project Xcode, cùng các thư viện:

| Nhóm | Framework |
|---|---|
| Facebook | `FBAEMKit`, `FBSDKCoreKit_Basics`, `FBSDKCoreKit`, `FBSDKLoginKit` |
| Firebase | `FirebaseAnalytics`, `FirebaseCore`, `FirebaseCoreDiagnostics`, `FirebaseCrashlytics`, `FirebaseInstallations`, `FirebaseMessaging`, … |
| AppsFlyer | `AppsFlyerLib` |
| Hệ thống | `StoreKit`, `WebKit`, `AdSupport`, `AppTrackingTransparency`, `AuthenticationServices`, `Accelerate`, `SystemConfiguration`, `Security`, `CoreTelephony`, `UserNotifications` |

### Bridging Header

Thêm một file Swift bất kỳ → Xcode hỏi tạo bridging header → chọn **Yes**. Không cần viết code Swift, chỉ giữ file.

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

> `NSUserTrackingUsageDescription` là bắt buộc khi dùng AppTrackingTransparency. Nội dung này hiện trong hộp thoại xin quyền từ iOS 14.5+, nên viết rõ ràng.

## 3. AppDelegate {#appdelegate}

### Khởi tạo SDK

Phải gọi `initSdk:` trước mọi hàm khác của SDK:

```objectivec
#import <JoySDK/JoySDK.h>

[[JoySDK instance] initSdk:^(NSString *status) {
    NSLog(@"SDK Init Status: %@", status);
}];
```

### Các hàm bắt buộc

Để SDK xử lý session, push token, deeplink và xin quyền ATT:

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

## 4. Đăng nhập {#auth}

Luồng: `initSdk:` → `setSdkDelegate:` → `showSignInView` → `loginSuccess` / `loginFail`.

### Gắn delegate

```objectivec
@interface YourViewController () <NSDKDelegate>
@end

- (void)viewDidLoad {
    [super viewDidLoad];
    [[JoySDK instance] setSdkDelegate:self];
}
```

### Xử lý kết quả

```objectivec
- (void)loginSuccess:(NSString *)userID
         andUserName:(NSString *)userName
             andName:(NSString *)name
      andAccessToken:(NSString *)access_token {
    // Đăng nhập thành công
}

- (void)loginFail:(NSString *)message {
    // Đăng nhập thất bại
}
```

| Tham số | Mô tả |
|---|---|
| `userID` | ID duy nhất của user, dùng làm tài khoản chính để đăng nhập game |
| `userName` | Username / nickname (tuỳ chọn hiển thị) |
| `name` | Tên hiển thị |
| `access_token` | Token phiên, gửi lên server game để xác thực |

### Hiện giao diện đăng nhập

```objectivec
[[JoySDK instance] showSignInView];
```

### Nhận sự kiện từ SDK

Đăng ký listener để nhận sự kiện SDK gửi về game (ví dụ khi người chơi đăng xuất):

```objectivec
[[JoySDK instance] setNotifyListener:^(NSString *type, NSDictionary *data) {
    if ([type isEqualToString:@"logout"]) {
        NSString *userId = data[@"userId"];
        // Game xử lý đăng xuất
    }
}];
```

> Gọi một lần, nên ngay sau `initSdk:`. SDK chỉ giữ **một** listener: gọi lại sẽ thay listener cũ, truyền `nil` để huỷ.

### Đăng xuất

Đăng xuất SDK, gửi callback về game và hiện lại form đăng nhập. Game cần đưa user về màn hình đăng nhập (outgame).

```objectivec
[[JoySDK instance] logout];
```

### Xoá tài khoản

Chỉ hiện nút xoá tài khoản khi `isSub` trả về `YES`:

```objectivec
self.deleteAccountButton.hidden = ![JoySDK instance].isSub;

[[JoySDK instance] deleteAccount:^(NSString *code) {
    if ([code isEqualToString:@"success"]) {
        // Xoá thành công → đăng xuất và cập nhật UI
    } else {
        // Xoá thất bại
    }
}];
```

## 5. Xác thực user (server) {#verify}

Server game dùng `access_token` để xác thực với hệ thống JoyGames. Chọn header **hoặc** query string:

```bash
# Header
curl -X GET "https://sdkapi.joygames.vn/internal/users/me" \
     -H "Authorization: ${accessToken}"

# Query string
curl -X GET "https://sdkapi.joygames.vn/internal/users/me?authorization=${accessToken}"
```

## 6. Xác minh số điện thoại {#fone-verify}

Luồng xác minh số điện thoại bắt buộc theo quy định. Chạy **không chặn**: game không cần chờ kết quả. Khi user xác minh xong, SDK gọi callback.

> 📌 **Khi nào gọi:** ngay sau khi khởi tạo SDK hoặc sau khi đăng nhập thành công.

```objectivec
[[JoySDK instance] foneVerify:^{
    // User đã xác minh số điện thoại
}];
```

## 7. Bảo trì {#maintenance}

Kiểm tra server trước khi cho vào game. Hàm **có chặn**:

- **Server đóng:** SDK hiện popup trạng thái kèm đếm ngược tới giờ mở lại, không gọi callback.
- **Server mở:** SDK gọi callback, đặt logic vào game tại đây.

> 📌 **Khi nào gọi:** khi user bấm "Vào game" sau khi chọn server. Không gọi sớm hơn (lúc mở app hay lúc đăng nhập).

```objectivec
[[JoySDK instance] maintenance:^{
    // Server đang mở — xử lý vào game tại đây
}];
```

## 8. Thanh toán (IAP) {#payment}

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
    // code == @"1" → thanh toán thành công
    // code == @"0" → thanh toán thất bại
    NSLog(@"payment code: %@ message: %@", code, message);
}];
```

> Việc trả vật phẩm được xử lý qua **callback server-to-server**, không xử lý trong app.

| Field | Mô tả |
|---|---|
| `productId` | ID sản phẩm IAP trên App Store Connect |
| `productName` | Tên sản phẩm |
| `orderId` | **Mã giao dịch duy nhất** từ server game |
| `serverId` | ID server (S1, S2…) |
| `roleId` | ID nhân vật trong game |
| `extraInfo` | Thông tin thêm, tuỳ chọn |
| `amount` | Số tiền |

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

// Event tuỳ chỉnh
[[JoySDK instance] trackingEvent:@"event_name"];
[[JoySDK instance] trackingEvent:@"event_with_data"
                      withValues:@{@"character": @"Luffy", @"server": @"S1"}];
```

### G_PaidType

| Giá trị | Mô tả |
|---|---|
| `Paid_FIRST` | Nạp lần đầu / nhận gói quà lần đầu |
| `Paid_WEEK` | Mua thẻ tuần lần đầu |
| `Paid_MONTH` | Mua thẻ tháng lần đầu |
| `Paid_BATTLE_PASS` | Mua Battle Pass lần đầu |

## 10. Mở trang web {#webpage}

| Loại | Mô tả |
|---|---|
| `PType_FBFanpage` | Mở fanpage Facebook |
| `PType_FBGroup` | Mở group Facebook |
| `PType_AppPage` | Mở trang app trên store |
| `PType_Review` | Mở cửa sổ đánh giá trong app |

```objectivec
[JoySDK toPage:PType_AppPage andCompleted:^{
    NSLog(@"completed");
}];
```

## Lưu ý {#notes}

- Mọi giá trị cấu hình (FacebookAppID, token, `GoogleService-Info.plist`) do team Vận hành cung cấp.
- Dữ liệu Firebase Analytics có thể trễ 1–2 giờ.
- Sản phẩm IAP trên App Store có thể mất 24–48 giờ mới khả dụng.
- Project mẫu đầy đủ có trong thư mục `ios-sample/sample`.
