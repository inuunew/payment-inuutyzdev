plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.inuutyzdev.jbcanvas"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.inuutyzdev.jbcanvas"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    // Kunci tetap untuk uji coba, supaya APK baru bisa menimpa APK lama
    signingConfigs {
        getByName("debug") {
            storeFile = file("test.keystore")
            storePassword = "jbcanvas123"
            keyAlias = "jb"
            keyPassword = "jbcanvas123"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
}
