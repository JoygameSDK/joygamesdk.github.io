# JoySDK for Android

Account management, Google Billing payments, AppsFlyer tracking, Crashlytics and push notifications via Firebase.

## Releases {#releases}

Get the latest SDK (`joysdk_x.x.x.aar`) and release notes from **[Joy-Android Releases](https://github.com/JoygameSDK/Joy-Android/releases)**.

## Requirements {#requirements}

| Item | Version |
|---|---|
| Java JDK | 17+ |
| Gradle | 8.13+ |
| Android Gradle Plugin | 8.13.0+ |
| minSdk | 24 |
| targetSdk | 36 |
| Billing | ≥ 9.1.0 |

> **Google Play target API requirement:** starting August 31, 2026, new apps and app updates must target Android 16 (API level 36) or higher. [Details](https://support.google.com/googleplay/android-developer/answer/11926878)

## 1. Add SDK & dependencies {#install}

Configuration files are provided by the **Operations team**:

1. Copy `joysdk_x.x.x.aar` into `app/libs`
2. Copy `nauth-services.json` into `assets`
3. Copy `google-services.json` into `app`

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
    implementation(name: 'joysdk_x.x.x', ext: 'aar') // x.x.x is the version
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

Configure Facebook Login in `res/values/strings.xml`:

```xml
<resources>
    <string name="app_name">SDKLab_demo</string>

    <!-- Facebook App ID (required for Facebook Login) -->
    <string name="facebook_app_id" translatable="false">FACEBOOK_APP_ID</string>

    <!-- Facebook Login Protocol Scheme -->
    <string name="facebook_app_scheme" translatable="false">fbFACEBOOK_APP_ID</string>
    <string name="fb_login_protocol_scheme" translatable="false">fbFACEBOOK_APP_ID</string>

    <!-- Facebook Client Token -->
    <string name="facebook_client_token" translatable="false">FACEBOOK_CLIENT_TOKEN</string>
</resources>
```

> Replace `FACEBOOK_APP_ID` and `FACEBOOK_CLIENT_TOKEN` with your actual values.
> `facebook_app_scheme` and `fb_login_protocol_scheme` use the format `fb<FACEBOOK_APP_ID>`.

## 4. Initialize SDK {#init}

Flow: `initSdk()` → `showSignIn()` → `UserListener` callback → success / failure.

Call **once** when the app starts, before any other SDK method:

```java
JoySDK.getInstance().initSdk(mainActivity);
```

## 5. Authentication {#auth}

### Show sign-in UI

Supports Google, Facebook and guest login. Results are returned via `UserListener`.

```java
JoySDK.getInstance().showSignIn(mActivity, userListener);
```

> Use `AppCompatActivity` instead of `Activity` for full AndroidX compatibility.

### Forward onActivityResult

Required for the SDK to receive Google/Facebook login results. Place it in `MainActivity` (or the activity that started the login):

```java
public class MainActivity extends AppCompatActivity {
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        JoySDK.getInstance().onActivityResult(requestCode, resultCode, data);
    }
}
```

### Login callback

```java
UserListener userListener = new UserListener() {
    @Override
    public void onSignInInfo(String userId, String username, String name, String accessToken) {
        // userId: use to log in to the game
        // accessToken: send to your game server for verification
        gameVerifyUserLogin(accessToken);
    }
    @Override
    public void onSignOut() { }
    @Override
    public void onFail(int code, String message) { }
};
```

### Logout

If the game reloads the Activity itself — logs out of the SDK and sends a callback only (no UI):

```java
JoySDK.getInstance().logout();
```

If the game does not reload the Activity — logs out, sends a callback, then shows the login form again:

```java
JoySDK.getInstance().logout(MainActivity.this);
```

## 6. Verify user (server) {#verify}

Your game server verifies `accessToken` with the JoyGames system. Use either a header **or** a query string:

```bash
# Header
curl -X GET "https://sdkapi.joygames.vn/internal/users/me" \
     -H "Authorization: ${accessToken}"

# Query string
curl -X GET "https://sdkapi.joygames.vn/internal/users/me?authorization=${accessToken}"
```

| Key | Description |
|---|---|
| `status` | `0` means success |
| `data.id` | Unique user ID, used to log in to the game |

## 7. Phone verification {#fone-verify}

Triggers the phone number verification required by national regulations. It runs **non-blocking**: the game does not need to wait for the result. When the user completes verification, the SDK fires `onOpen`.

> 📌 **When to call:** right after SDK initialization or after a successful login.

```java
JoySDK.dialog().foneVerify(MainActivity.this, new MaintenanceListener() {
    @Override
    public void onOpen() {
        // User verified their phone number. Can be left empty.
    }
});
```

## 8. Maintenance {#maintenance}

Checks server availability before letting the user enter the game. This call is **blocking**: during maintenance the SDK shows a notice and does not fire the callback. `onOpen` fires only when the server is open.

> 📌 **When to call:** when the user taps "Enter Game" after selecting a server.

```java
JoySDK.dialog().maintenance(MainActivity.this, new MaintenanceListener() {
    @Override
    public void onOpen() {
        // Server is open — enter-game logic goes here
    }
});
```

## 9. Payment {#payment}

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

| Key | Description |
|---|---|
| `productId` | Product ID defined in Google Play Console |
| `productName` | Product name |
| `orderId` | **Unique transaction ID** generated by the game before the purchase |
| `serverId` | Server ID (for multi-server games) |
| `roleId` | In-game character/role ID |
| `extraInfo` | Additional custom information |
| `amount` | Amount |

## 10. Tracking {#tracking}

| Method | When to call |
|---|---|
| `createRole(String roleId)` | Role created successfully |
| `tutorialCompleted()` | Player completes the newbie tutorial |
| `purchargeCheckOut()` | Player taps any in-game payment point |
| `paid(PaidType type)` | Player pays successfully |
| `levelUp(int level)` | Player reaches a level |
| `vipLevelUp(int level)` | Player reaches a VIP level |
| `retention(int day)` | Player returns on day N |
| `joinGuild()` | Player joins or creates a guild |
| `stageComplete()` / `stageComplete(int stage)` | Stage completed (defaults to stage 1) |

### PaidType

| Value | Description |
|---|---|
| `PaidType.FIRST` | First payment / first gift package received |
| `PaidType.WEEK` | First week card purchase |
| `PaidType.MONTH` | First month card purchase |
| `PaidType.BATTLE_PASS` | First Battle Pass purchase |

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

    // Custom event
    JoySDK.tracking().trackingEvent("event_name");

    JSONObject j = new JSONObject();
    j.put("character", "CharacterName");
    j.put("server", "ServerID");
    JoySDK.tracking().trackingEvent("event_name", j);
} catch (Exception error) {
    Log.e("Tracking Error", error.getMessage());
}
```

## 11. Web pages {#webpage}

| PageType | Description |
|---|---|
| `PageType.FB_FANPAGE` | Facebook fanpage |
| `PageType.FB_GROUP` | Facebook group |
| `PageType.APP_PAGE` | App store page |
| `PageType.REVIEW` | In-app review dialog |

```java
JoySDK.toPage(this, PageType.REVIEW, new PageListener() {
    @Override
    public void onCompleted() { }
});
```

## Notes {#notes}

- Create a Google App ID in Google Cloud Console to enable Sign in with Google.
- A `google-services.json` from Firebase Console is required for Push, Crashlytics and Analytics. Firebase data may be delayed by several hours.
- Products on Google Play may take 24–48 hours to become active for transactions.
