# MP Warehouse Pro - SPA LED GOLD SK

تطبيق ويب عربي لإدارة المخزون وحركات المواد الأولية والهدر والمطابقة المحاسبية الخاصة بمشروع **SPA LED GOLD SK**.

## الرابط المنشور

- التطبيق: https://arsamss038-commits.github.io/mp-warehouse-pro-spa-led-gold-sk/
- المستودع: https://github.com/arsamss038-commits/mp-warehouse-pro-spa-led-gold-sk

## البيانات الحالية

يتم تحميل البيانات الأساسية من ملف Excel المرفق `MP .xlsx`:

| القسم | عدد السجلات |
|---|---:|
| قاعدة البيانات | 183 صنفاً |
| حركة المواد الأولية | 170 حركة |
| حركة الهدر | لا توجد سجلات حالياً |

بيانات الأصناف والحركات متاحة داخل ملفات JSON داخل مشروع Next.js ضمن:

```text
mp-warehouse-app/src/app/items.json
mp-warehouse-app/src/app/movements.json
mp-warehouse-app/src/app/waste.json
```

## الأدوار والأرقام السرية

| الدور | الرقم السري الافتراضي |
|---|---:|
| أمين المخزن | 1101 |
| Chief Technical Coordinator | 2202 |
| PLANNING | 4404 |
| مراقب الجودة | 3303 |

يجب تغيير الأرقام السرية الافتراضية قبل الاعتماد الإنتاجي.

صلاحيات الأدوار:

- **أمين المخزن**: تسجيل وتعديل وحذف حركات المخزون.
- **Chief Technical Coordinator**: الإشراف والمطابقة وإدارة العمليات.
- **PLANNING**: التخطيط والمراجعة وإدارة الحركات والمطابقة.
- **مراقب الجودة**: عرض البيانات والتدقيق دون تعديل أو حذف.

## تشغيل النسخة المحلية

يتطلب المشروع Node.js 20 أو أحدث.

```powershell
cd "mp-warehouse-app"
npm install
npm run dev
```

افتح:

```text
http://localhost:3000
```

لتشغيل النسخة الثابتة المنشورة في الجذر:

```powershell
python -m http.server 8080
```

ثم افتح `http://localhost:8080`.

## إعادة استيراد Excel

استبدل ملف `MP .xlsx` بالنسخة المحدثة ثم نفذ:

```powershell
cd "mp-warehouse-app"
python import_excel.py
npm run build
```

ملف `import_excel.py` يدعم أوراق Excel التالية:

- `DATA BASE`
- `RAW MATERIAL MOOVMENT`
- `WASTE MOOVMENT`

## النشر على GitHub Pages

المشروع الرئيسي منشور آلياً عبر GitHub Actions عند دفع التغييرات إلى الفرع `main`.

ملف سير العمل:

```text
.github/workflows/pages.yml
```

لنشر نسخة Next.js جديدة:

```powershell
cd "mp-warehouse-app"
npm run build

cd ..
Remove-Item -Recurse -Force _next,404,_not-found -ErrorAction SilentlyContinue
Remove-Item -Force index.html,index.txt,__next.__PAGE__.txt,__next._tree.txt -ErrorAction SilentlyContinue
Copy-Item -Path "mp-warehouse-app\out\*" -Destination . -Recurse -Force

git add -A
git commit -m "Update warehouse application"
git push origin main
```

## التخزين والحالة الحالية

- النسخة المنشورة حاليّة لا تحتوي قاعدة بيانات مشتركة.
- البيانات المعدلة حديثاً تُحفظ في المتصفح عبر `localStorage`.
- المصادقة الواجهية تعتمد أرقاماً سرية داخل التطبيق ولا تعتبر مصادقة خادمية آمنة.
- التغييرات غير متزامنة تلقائياً بين أجهزة المستخدمين.
- النسخة الثابتة مناسبة للعرض والتجربة والنشر المجاني.

للوصول إلى استخدام مؤسسي متعدد المستخدمين يلزم ربط Supabase أو مزود قاعدة بيانات حقيقي، وتفعيل المصادقة وقواعد الوصول من الخادم.

## بنية المشروع

```text
.
├── mp-warehouse-app/
│   ├── src/app/page.tsx
│   ├── src/app/globals.css
│   ├── src/app/items.json
│   ├── src/app/movements.json
│   ├── src/app/waste.json
│   ├── import_excel.py
│   └── next.config.ts
├── .github/workflows/pages.yml
├── MP .xlsx
└── index.html
```
