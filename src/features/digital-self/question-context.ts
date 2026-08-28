import type { DigitalSelfQuestionEvidence } from "./question-schema";

function tokens(value: string) {
  const chunks = value.toLocaleLowerCase("zh-CN").split(/[\s，。？！、：；,.?!:;]+/).filter(Boolean);
  return [...new Set(chunks.flatMap((chunk) => {
    if (!/[\u3400-\u9fff]/.test(chunk)) return chunk.length >= 2 ? [chunk] : [];
    const pieces = [chunk];
    for (let size = 2; size <= Math.min(4, chunk.length); size += 1) {
      for (let index = 0; index <= chunk.length - size; index += 1) pieces.push(chunk.slice(index, index + size));
    }
    return pieces;
  }))];
}
export function selectQuestionContext(question: string, sources: DigitalSelfQuestionEvidence[]) {
  const questionTokens=tokens(question);
  const perType=new Map<string,number>();
  return [...sources].sort((a,b) => {
    const score=(item:DigitalSelfQuestionEvidence)=>questionTokens.reduce((total,token)=>total+(item.label.toLocaleLowerCase("zh-CN").includes(token)?3:0)+(item.summary.toLocaleLowerCase("zh-CN").includes(token)?2:0),0);
    return score(b)-score(a)||b.happenedAt.localeCompare(a.happenedAt)||a.id.localeCompare(b.id);
  }).filter((item)=>{const count=perType.get(item.type)??0;if(count>=5)return false;perType.set(item.type,count+1);return true;}).slice(0,16);
}
