/* App Android do Dashboard Geral: abre o site em tela cheia (Trusted Web Activity), com o mesmo login e o mesmo banco.
   A chave de assinatura vem dos segredos do GitHub (ANDROID_KEYSTORE_B64 e ANDROID_KEYSTORE_PASS), nunca do repositório. */
plugins {
    id("com.android.application")
}

val numeroVersao = (System.getenv("VERSION_CODE") ?: "1").toInt()
val chave = System.getenv("KEYSTORE_PATH")

android {
    namespace = "io.github.doogitos.dashboard"
    compileSdk = 34

    defaultConfig {
        applicationId = "io.github.doogitos.dashboard"
        minSdk = 21
        targetSdk = 34
        versionCode = numeroVersao
        versionName = "1.0.$numeroVersao"
    }

    signingConfigs {
        if (chave != null) {
            create("release") {
                storeFile = file(chave)
                storePassword = System.getenv("KEYSTORE_PASS")
                keyAlias = "dashboard"
                keyPassword = System.getenv("KEYSTORE_PASS")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (chave != null) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.5.0")
}
