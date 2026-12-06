export function parseCourseDraft(text:string){const title=text.match(/^Title:\s*(.+)$/im)?.[1]?.trim()??'';const summary=text.match(/^Summary:\s*(.+)$/im)?.[1]?.trim()??'';const outline=text.split(/^Outline:\s*/im)[1]?.trim()??text.trim();return{title,summary,outline};}
export function courseSlug(title:string,id:string){return `${title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}-${id.slice(0,6)}`;}
export function commissionCents(monthlyTuitionCents:number,percent:number){return Math.round(monthlyTuitionCents*percent/100);}
