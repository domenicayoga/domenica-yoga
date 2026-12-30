// ROOT follows an individual 5 practice / 2 rest cycle from enrollment.
export function rootUnlockDay(id){
 const n=Number(id);
 if(!Number.isInteger(n)||n<1||n>40)throw new RangeError('invalid_root_lesson');
 const i=n-1;
 return Math.floor(i/5)*7+i%5;
}
export function rootLesson(lesson){
 return {...lesson,unlock_day:rootUnlockDay(lesson.id)};
}
