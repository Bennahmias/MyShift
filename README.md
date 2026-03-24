# ⏱️ MyShift — שעון נוכחות

> אפליקציית PWA למעקב נוכחות ומשמרות, עם ממשק מודרני בעברית ושמירה בענן.

![Status](https://img.shields.io/badge/status-active-brightgreen)
![PWA](https://img.shields.io/badge/PWA-ready-blue)
![Firebase](https://img.shields.io/badge/backend-Firebase-orange)
![Deploy](https://img.shields.io/badge/deploy-Vercel-black)

---

## 🌟 תכונות עיקריות

- ⏲️ **שעון משמרת בזמן אמת** — כניסה ויציאה ממשמרת בלחיצה אחת
- 📊 **סטטיסטיקות חודשיות** — סה"כ שעות, ימי חופש וימי מילואים
- 📝 **הוספה ועריכה ידנית** — הוספת משמרות רטרואקטיבית עם תמיכה במשמרות לילה
- 📅 **ניווט חודשי** — מעבר בין חודשים וצפייה בהיסטוריית משמרות
- 📤 **ייצוא CSV** — הורדת דו"ח חודשי בקובץ אקסל
- 🔄 **סנכרון בענן** — שמירה אוטומטית ב-Firebase Firestore
- 📱 **מותאם לנייד** — עיצוב Mobile-First עם תמיכה ב-iOS (PWA)
- 🌙 **Dark Mode** — ממשק Neumorphic כהה ומעוצב

---

## 🛠️ טכנולוגיות

| טכנולוגיה | שימוש |
|---|---|
| HTML5, CSS3, JavaScript (ES Modules) | צד לקוח |
| Firebase Firestore | מסד נתונים בענן |
| PWA (manifest.json) | התקנה כאפליקציה |
| Vercel | אירוח ודיפלוי |

---

## 🚀 התקנה והרצה

### דרישות מקדימות
- חשבון [Firebase](https://firebase.google.com/) עם פרויקט Firestore
- חשבון [Vercel](https://vercel.com/) (לדיפלוי)

### שלבים

1. **שכפל את הריפו:**
   ```bash
   git clone https://github.com/Bennahmias/MyShift.git
   cd MyShift
   ```

2. **הגדר Firebase:**  
   פתח את `script.js` ועדכן את `firebaseConfig` עם הפרטים מהפרויקט שלך:
   ```js
   const firebaseConfig = {
       apiKey: "YOUR_API_KEY",
       authDomain: "YOUR_PROJECT.firebaseapp.com",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_PROJECT.appspot.com",
       messagingSenderId: "YOUR_SENDER_ID",
       appId: "YOUR_APP_ID"
   };
   ```

3. **הרץ מקומית:**  
   פתח את `index.html` בדפדפן, או השתמש בשרת פיתוח מקומי:
   ```bash
   npx serve .
   ```

4. **דיפלוי ל-Vercel:**
   ```bash
   vercel --prod
   ```

---

## 📂 מבנה הפרויקט

```
MyShift/
├── index.html        # עמוד ראשי — מבנה ה-UI
├── style.css         # עיצוב — Dark Neumorphic, RTL
├── script.js         # לוגיקה — Firebase, טיימר, ניהול משמרות
├── manifest.json     # הגדרות PWA
└── README.md
```

---
