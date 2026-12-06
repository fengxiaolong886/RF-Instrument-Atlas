import { tasks, verdicts } from './tasks.js';

const key='rf-instrument-atlas.verification-history';
const limit=30;

export function createReport(attempt,records,answer,review,id,submittedAt){
  return JSON.parse(JSON.stringify({version:1,id,submittedAt,attempt,records,answer,review,
    task:{title:tasks[attempt.id].title,brief:tasks[attempt.id].brief}}));
}

function isReport(report){
  return report?.version===1&&typeof report.id==='string'&&Number.isFinite(Date.parse(report.submittedAt))&&
    Object.hasOwn(tasks,report.attempt?.id)&&Object.hasOwn(verdicts,report.answer?.decision)&&
    (report.attempt.id==='spur'?Array.isArray(report.attempt.tones)&&report.attempt.tones.length>0:
      report.attempt.id==='cable'?typeof report.attempt.sample==='string':
        Object.hasOwn(tasks[report.attempt.id].choices,report.attempt.fault))&&
    Object.hasOwn(verdicts,report.review?.outcome)&&typeof report.review.passed==='boolean'&&
    Array.isArray(report.records)&&report.records.every(record=>record&&typeof record==='object')&&
    Array.isArray(report.review.checks)&&report.review.checks.every(check=>typeof check?.ok==='boolean'&&
      Array.isArray(check.label)&&check.label.length===2);
}

export function readHistory(storage){
  try{
    const entries=JSON.parse(storage?.getItem(key)??'[]');
    return Array.isArray(entries)?entries.filter(isReport).slice(0,limit):[];
  }catch{return [];}
}

export function saveReport(storage,current,report){
  const unique=new Map();
  for(const item of [report,...current,...readHistory(storage)])if(!unique.has(item.id))unique.set(item.id,item);
  const reports=[...unique.values()].sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt)).slice(0,limit);
  try{
    if(!storage)return {reports,persisted:false};
    storage.setItem(key,JSON.stringify(reports));
    return {reports,persisted:true};
  }catch{return {reports,persisted:false};}
}
