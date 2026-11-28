# JoySDK cho Android

Quản lý tài khoản, thanh toán Google Billing, tracking AppsFlyer, Crashlytics và Push Notification qua Firebase.

## Bản phát hành {#releases}

Tải bản SDK mới nhất (`joysdk_x.x.x.aar`) và xem ghi chú phát hành tại **[Joy-Android Releases](https://github.com/JoygameSDK/Joy-Android/releases)**.

## Yêu cầu {#requirements}

| Thành phần | Phiên bản |
|---|---|
| Java JDK | 17+ |
| Gradle | 8.13+ |
| Android Gradle Plugin | 8.13.0+ |
| minSdk | 24 |
| targetSdk | 36 |
| Billing | ≥ 9.1.0 |

> **Yêu cầu target API của Google Play:** từ 31/08/2026, app mới và bản cập nhật phải target Android 16 (API 36) trở lên. [Chi tiết](https://support.google.com/googleplay/android-developer/answer/11926878)

## 1. Thêm SDK & dependencies {#install}

Các file cấu hình do **team Vận hành** cung cấp:

1. Copy `joysdk_x.x.x.aar` vào thư mục `app/libs`
2. Copy `nauth-services.json` vào thư mục `assets`
3. Copy `google-services.json` vào thư mục `app`

```plaintext
app/libs/joysdk_x.x.x.aar
app/google-services.json
app/src/main/assets/nauth-services.json
```

### build.gradle (project)

```gradle
dependencies {
    classpath 'com.android.tools.build:gradle:8.4.2'
    classpath 'com.google.gms:google-services:4.3.3'
    classpath 'com.google.firebase:firebase-crashlytics-gradle:2.9.0'
    //...
}
```

### build.gradle (app)

```gradle
repositories {
    flatDir {
        dirs 'libs'
    }
}
dependencies {
    implementation(name: 'joysdk_x.x.x', ext: 'aar') // x.x.x là version
    implementation 'com.google.android.gms:play-services-auth:21.6.0'
    implementation 'com.facebook.android:facebook-android-sdk:latest.release'
    implementation 'com.android.billingclient:billing:9.1.0'
    implementation 'com.google.guava:guava:33.6.0-android'
    // http request
    implementation 'com.squareup.okhttp3:okhttp:5.4.0'
    // appsflyer
    implementation 'com.appsflyer:af-android-sdk:6.18.1'
    implementation 'com.android.installreferrer:installreferrer:2.2'
    // firebase
    implementation(platform("com.google.firebase:firebase-bom:34.15.0"))
    implementation("com.google.firebase:firebase-analytics")
    implementation("com.google.firebase:firebase-messaging")
    implementation("com.google.firebase:firebase-crashlytics")

    implementation 'androidx.browser:browser:1.8.0'
    // Play In-App Review
    implementation 'com.google.android.play:review:2.0.2'
    //...
}
```

## 2. AndroidManifest.xml {#manifest}

```xml
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="com.google.android.gms.permission.AD_ID" />
<uses-permission android:name="com.android.vending.BILLING" />

<application ...>
    <service android:name="com.joysdk.libs.ntracking.NFirebaseMessagingService"
        android:exported="false">
        <intent-filter>
            <action android:name="com.google.firebase.MESSAGING_EVENT" />
        </intent-filter>
    </service>

    <receiver android:name="com.appsflyer.SingleInstallBroadcastReceiver"
        android:exported="true">
        <intent-filter>
            <action android:name="com.android.vending.INSTALL_REFERRER" />
        </intent-filter>
    </receiver>

    <activity android:name="com.joysdk.libs.auth.GoogleManager$SignInActivity"
        android:screenOrientation="fullSensor" tools:ignore="Instantiatable" />
    <activity android:name="com.joysdk.libs.auth.FacebookManager$SignInActivity"
        android:screenOrientation="fullSensor" tools:ignore="Instantiatable" />

    <meta-data android:name="com.facebook.sdk.ApplicationId"
        android:value="@string/facebook_app_id" />
    <meta-data android:name="com.facebook.sdk.ClientToken"
        android:value="@string/facebook_client_token" />

    <activity android:name="com.facebook.FacebookActivity"
        android:configChanges="keyboard|keyboardHidden|screenLayout|screenSize|orientation"
        android:label="@string/app_name" />

    <activity android:name="com.facebook.CustomTabActivity"
        android:exported="true">
        <intent-filter>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.DEFAULT" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="@string/fb_login_protocol_scheme" />
        </intent-filter>
    </activity>
</application>
```

## 3. strings.xml {#strings}

Cấu hình Facebook Login trong `res/values/strings.xml`:

```xml
<resources>
    <string name="app_name">SDKLab_demo</string>

    <!-- Facebook App ID (bắt buộc cho Facebook Login) -->
    <string name="facebook_app_id" translatable="false">FACEBOOK_APP_ID</string>

    <!-- Facebook Login Protocol Scheme -->
    <string name="facebook_app_scheme" translatable="false">fbFACEBOOK_APP_ID</string>
    <string name="fb_login_protocol_scheme" translatable="false">fbFACEBOOK_APP_ID</string>

    <!-- Facebook Client Token -->
    <string name="facebook_client_token" translatable="false">FACEBOOK_CLIENT_TOKEN</string>
</resources>
```

> Thay `FACEBOOK_APP_ID` và `FACEBOOK_CLIENT_TOKEN` bằng giá trị thật.
> `facebook_app_scheme` và `fb_login_protocol_scheme` có dạng `fb<FACEBOOK_APP_ID>`.

## 4. Khởi tạo SDK {#init}

Luồng: `initSdk()` → `showSignIn()` → callback `UserListener` → thành công / thất bại.

Gọi **một lần** khi app khởi động, trước mọi hàm khác của SDK:

```java
JoySDK.getInstance().initSdk(mainActivity);
```

## 5. Đăng nhập {#auth}

### Hiện giao diện đăng nhập

Hỗ trợ Google, Facebook và đăng nhập khách. Kết quả trả về qua `UserListener`.

```java
JoySDK.getInstance().showSignIn(mActivity, userListener);
```

> Nên dùng `AppCompatActivity` thay cho `Activity` để tương thích đầy đủ với AndroidX.

### Chuyển tiếp onActivityResult

Bắt buộc để SDK nhận kết quả đăng nhập Google/Facebook. Đặt trong `MainActivity` hoặc activity đã gọi đăng nhập:

```java
public class MainActivity extends AppCompatActivity {
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        JoySDK.getInstance().onActivityResult(requestCode, resultCode, data);
    }
}
```

### Callback đăng nhập

```java
UserListener userListener = new UserListener() {
    @Override
    public void onSignInInfo(String userId, String username, String name, String accessToken) {
        // userId: dùng để đăng nhập game
        // accessToken: gửi lên server game để xác thực
        gameVerifyUserLogin(accessToken);
    }
    @Override
    public void onSignOut() { }
    @Override
    public void onFail(int code, String message) { }
};
```

### Đăng xuất

Nếu game tự reload Activity: chỉ đăng xuất SDK và gửi callback, không hiện UI.

```java
JoySDK.getInstance().logout();
```

Nếu game không reload Activity: đăng xuất, gửi callback rồi hiện lại form đăng nhập.

```java
JoySDK.getInstance().logout(MainActivity.this);
```

## 6. Xác thực user (server) {#verify}

Server game dùng `accessToken` để xác thực với hệ thống JoyGames. Chọn header **hoặc** query string:

```bash
# Header
curl -X GET "https://sdkapi.joygames.vn/internal/users/me" \
     -H "Authorization: ${accessToken}"

# Query string
curl -X GET "https://sdkapi.joygames.vn/internal/users/me?authorization=${accessToken}"
```

| Key | Mô tả |
|---|---|
| `status` | `0` là thành công |
| `data.id` | ID duy nhất của user, dùng để đăng nhập game |

## 7. Xác minh số điện thoại {#fone-verify}

Luồng xác minh số điện thoại bắt buộc theo quy định. Chạy **không chặn**: game không cần chờ kết quả. Khi user xác minh xong, SDK gọi `onOpen`.

> 📌 **Khi nào gọi:** ngay sau khi khởi tạo SDK hoặc sau khi đăng nhập thành công.

```java
JoySDK.dialog().foneVerify(MainActivity.this, new MaintenanceListener() {
    @Override
    public void onOpen() {
        // User đã xác minh số điện thoại. Có thể để trống.
    }
});
```

## 8. Bảo trì {#maintenance}

Kiểm tra server trước khi cho vào game. Hàm **có chặn**: nếu đang bảo trì, SDK hiện thông báo và không gọi callback. `onOpen` chỉ được gọi khi server mở.

> 📌 **Khi nào gọi:** khi user bấm "Vào game" sau khi chọn server.

```java
JoySDK.dialog().maintenance(MainActivity.this, new MaintenanceListener() {
    @Override
    public void onOpen() {
        // Server đang mở — xử lý vào game tại đây
    }
});
```

## 9. Thanh toán {#payment}

```java
ProductObject productObject = new ProductObject();
productObject.productId = "";
productObject.productName = "";
productObject.orderId = "";
productObject.serverId = "";
productObject.roleId = "";
productObject.extraInfo = "";
productObject.amount = "";

JoySDK.getInstance().payment(mActivity, productObject, new PaymentListener() {
    @Override
    public void onSuccess(String message) { }
    @Override
    public void onFail(String message) { }
});
```

| Key | Mô tả |
|---|---|
| `productId` | ID sản phẩm khai báo trên Google Play Console |
| `productName` | Tên sản phẩm |
| `orderId` | **Mã giao dịch duy nhất** do game tạo trước khi thanh toán |
| `serverId` | ID server (game nhiều server) |
| `roleId` | ID nhân vật trong game |
| `extraInfo` | Thông tin thêm, tuỳ chỉnh |
| `amount` | Số tiền |

## 10. Tracking {#tracking}

| Hàm | Khi nào gọi |
|---|---|
| `createRole(String roleId)` | Tạo nhân vật thành công |
| `tutorialCompleted()` | Hoàn thành hướng dẫn tân thủ |
| `purchargeCheckOut()` | Bấm vào bất kỳ điểm nạp nào trong game |
| `paid(PaidType type)` | Nạp tiền thành công |
| `levelUp(int level)` | Đạt level |
| `vipLevelUp(int level)` | Đạt VIP level |
| `retention(int day)` | Quay lại game vào ngày thứ N |
| `joinGuild()` | Vào hoặc tạo guild |
| `stageComplete()` / `stageComplete(int stage)` | Hoàn thành stage (mặc định stage 1) |

### PaidType

| Giá trị | Mô tả |
|---|---|
| `PaidType.FIRST` | Nạp lần đầu / nhận gói quà lần đầu |
| `PaidType.WEEK` | Mua thẻ tuần lần đầu |
| `PaidType.MONTH` | Mua thẻ tháng lần đầu |
| `PaidType.BATTLE_PASS` | Mua Battle Pass lần đầu |

```java
try {
    JoySDK.tracking().createRole("roleid_123");
    JoySDK.tracking().tutorialCompleted();
    JoySDK.tracking().purchargeCheckOut();
    JoySDK.tracking().paid(PaidType.FIRST);
    JoySDK.tracking().levelUp(10);
    JoySDK.tracking().vipLevelUp(1);
    JoySDK.tracking().retention(1);
    JoySDK.tracking().joinGuild();
    JoySDK.tracking().stageComplete();
    JoySDK.tracking().stageComplete(2);

    // Event tuỳ chỉnh
    JoySDK.tracking().trackingEvent("event_name");

    JSONObject j = new JSONObject();
    j.put("character", "CharacterName");
    j.put("server", "ServerID");
    JoySDK.tracking().trackingEvent("event_name", j);
} catch (Exception error) {
    Log.e("Tracking Error", error.getMessage());
}
```

## 11. Mở trang web {#webpage}

| PageType | Mô tả |
|---|---|
| `PageType.FB_FANPAGE` | Fanpage Facebook |
| `PageType.FB_GROUP` | Group Facebook |
| `PageType.APP_PAGE` | Trang app trên store |
| `PageType.REVIEW` | Cửa sổ đánh giá trong app |

```java
JoySDK.toPage(this, PageType.REVIEW, new PageListener() {
    @Override
    public void onCompleted() { }
});
```

## Lưu ý {#notes}

- Cần tạo Google App ID trên Google Cloud Console để dùng Sign in with Google.
- Cần `google-services.json` từ Firebase Console cho Push, Crashlytics và Analytics. Dữ liệu Firebase có thể trễ vài giờ.
- Sản phẩm trên Google Play có thể mất 24–48 giờ mới active để giao dịch.
