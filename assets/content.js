/* بيانات المنهج — إضافة صف أو درس جديد = إضافة ملف محتوى هنا فقط */
window.ICT = window.ICT || {};

window.ICT.grade = {
  id: "p3t1",
  title: "الصف الثالث الإعدادي",
  term: "الفصل الدراسي الأول",
  subject: "تكنولوجيا المعلومات والاتصالات",
  teacher: "مستر مصطفى إبراهيم"
};

window.ICT.lessons = [];

/* تحميل ملفات الدروس بعد هذا الملف */
window.ICT.addLesson = function (lesson) {
  window.ICT.lessons.push(lesson);
};
