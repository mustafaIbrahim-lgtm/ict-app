/* بيانات المنهج — إضافة صف أو درس جديد = إضافة ملف محتوى هنا فقط */
window.ICT = window.ICT || {};

window.ICT.grades = [
  {
    id: "p3t1",
    title: "الصف الثالث الإعدادي",
    short: "٣ إعدادي",
    term: "الفصل الدراسي الأول",
    subject: "تكنولوجيا المعلومات والاتصالات",
    teacher: "مستر مصطفى إبراهيم"
  },
  {
    id: "p1t1",
    title: "الصف الأول الإعدادي",
    short: "١ إعدادي",
    term: "الفصل الدراسي الأول",
    subject: "تكنولوجيا المعلومات والاتصالات",
    teacher: "مستر مصطفى إبراهيم"
  }
];

window.ICT.grade = window.ICT.grades[0];
window.ICT.lessons = [];

/* تحميل ملفات الدروس بعد هذا الملف */
window.ICT.addLesson = function (lesson) {
  if (!lesson.grade) lesson.grade = "p3t1";
  window.ICT.lessons.push(lesson);
};
