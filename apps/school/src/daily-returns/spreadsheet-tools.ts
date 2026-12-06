import {parseDailyWorkbook,maxWorkbookBytes} from './workbook.js';
export {exportWorkbook,exportTables} from './excel.js';
export async function previewFile(file:File){
  if(file.size>maxWorkbookBytes)throw Error('Choose a workbook of up to 2 MB.');
  return parseDailyWorkbook(new Uint8Array(await file.arrayBuffer()),file.name,s=>new DOMParser().parseFromString(s,'text/xml'));
}
