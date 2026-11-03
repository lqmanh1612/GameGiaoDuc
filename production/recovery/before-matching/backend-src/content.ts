/** Supported option modes; preserves ADR0004 option/key JSON and ADR0003 scoring. */
export const supportedModes=['CLASSIC_QUIZ','TRUE_FALSE'] as const;
export const supportedTypes=['MULTIPLE_CHOICE','TRUE_FALSE'] as const;
export function typeForMode(mode:string){return mode==='CLASSIC_QUIZ'?'MULTIPLE_CHOICE':mode==='TRUE_FALSE'?'TRUE_FALSE':null;}
export function questionProblems(content:any,key:any,type='MULTIPLE_CHOICE'){
 const errors:string[]=[];
 if(!supportedTypes.includes(type as typeof supportedTypes[number]))errors.push('Loại câu hỏi chưa được hỗ trợ.');
 if(typeof content?.text!=='string'||!content.text.trim())errors.push('Câu hỏi chưa có nội dung.');
 const options=Array.isArray(content?.options)?content.options:[];
 if(options.length<2||options.length>4)errors.push('MCQ cần từ 2 đến 4 đáp án.');
 if(options.some((o:any)=>typeof o?.text!=='string'||!o.text.trim()))errors.push('Đáp án không được để trống.');
 if(new Set(options.map((o:any)=>String(o?.text||'').normalize('NFC').trim().toLocaleLowerCase('vi'))).size!==options.length)errors.push('Nội dung đáp án phải khác nhau.');
 if(new Set(options.map((o:any)=>o?.id)).size!==options.length)errors.push('ID đáp án bị trùng.');
 if(!options.some((o:any)=>o?.id===key?.optionId))errors.push('Chọn một đáp án đúng.');
 if(type==='TRUE_FALSE'&&(options.length!==2||!options.some((o:any)=>o?.id==='true'&&o.text==='Đúng')||!options.some((o:any)=>o?.id==='false'&&o.text==='Sai')))errors.push('Đúng/Sai phải có đúng hai lựa chọn true/Đúng và false/Sai.');
 return errors;
}
