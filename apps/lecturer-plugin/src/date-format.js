/** Examples of the Date format choices (add-date-format-setting). The Lecturer app
 * writes the dates (app/authoring/dates.py); these month names must equal its own,
 * which tests/date-format.test.js checks. */
export const DATE_FORMATS=['numeric','iso','long-de','long-en','month-year-de','month-year-en'];
export const MONTHS={
 de:['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],
 en:['January','February','March','April','May','June','July','August','September','October','November','December'],
};
const pad=n=>String(n).padStart(2,'0');
export function formatDateExample(date,format){
 const day=date.getDate(),month=date.getMonth(),year=date.getFullYear();
 if(format==='numeric')return `${pad(day)}.${pad(month+1)}.${year}`;
 if(format==='iso')return `${year}-${pad(month+1)}-${pad(day)}`;
 const name=MONTHS[format.slice(-2)]?.[month];
 if(format==='long-de')return `${day}. ${name} ${year}`;
 if(format==='long-en')return `${day} ${name} ${year}`;
 if(format==='month-year-de'||format==='month-year-en')return `${name} ${year}`;
 return format;
}
