# ITACHI WORLD — Android Studio Project (MyApplication.apk)

यह पूरा Android Studio प्रोजेक्ट आपके मौजूदा **ITACHI WORLD** लाइव ऐप से जुड़ा हुआ है:
`https://ais-pre-zb4z2zwor5dg4m6vavw3qw-1030838681567.asia-northeast1.run.app`

इसमें आपका पूरा डिजाइन, लॉगिन सिस्टम (Google/Facebook/Email), Firestore डेटाबेस, Live Voice Rooms (Microphone permission), चैट, गिफ्ट्स, Shop, Permanent Advance Rooms और Profile DP Upload बिल्कुल वैसे ही काम करते हैं।

---

## तरीका 1: Android Studio से एक क्लिक में APK बनाना
1. इस पूरे फोल्डर को Extract करें।
2. **Android Studio** खोलें → **Open** → इस फोल्डर को चुनें।
3. Gradle Sync पूरा होने दें (1–2 मिनट)।
4. ऊपर मेनू में **Build → Build Bundle(s) / APK(s) → Build APK(s)** पर क्लिक करें।
5. आपकी APK फाइल तैयार होगी: `app/build/outputs/apk/debug/MyApplication.apk`

## तरीका 2: 1-Click Script से (PC पर Gradle/SDK हो तो)
- **Windows:** `build-apk.bat` पर डबल-क्लिक करें।
- **Mac/Linux:** `./build-apk.sh` चलाएं।
- आउटपुट फाइल: `./MyApplication.apk`

## तरीका 3: बिना PC / Android Studio के Cloud में APK बनाना (Free — GitHub Actions)
1. GitHub.com पर एक नया repo बनाएं।
2. इस फोल्डर की सभी फाइलें (जिसमें `.github/workflows/build-apk.yml` भी है) अपलोड करें।
3. **Actions** टैब में जाएं → **Build ITACHI WORLD APK** → **Run workflow**।
4. 2–3 मिनट में **MyApplication-APK** Artifact से सीधा **`MyApplication.apk`** डाउनलोड करें और अपने फोन में इंस्टॉल करें।

## तरीका 4: बिना APK बनाए तुरंत फोन में App Icon पाएं (2 सेकंड, Free)
1. फोन के **Google Chrome** में खोलें: `https://ais-pre-zb4z2zwor5dg4m6vavw3qw-1030838681567.asia-northeast1.run.app`
2. **`⋮` (3 dots) → Install app / Add to Home screen** दबाएं।
