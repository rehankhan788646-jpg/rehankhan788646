# Keep WebView JavaScript interfaces and Kotlin classes intact
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
