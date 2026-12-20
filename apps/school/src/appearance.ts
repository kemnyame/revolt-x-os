// Only these public design choices are copied to a school document.
export const choices={
  font:['dm-sans','inter','manrope','system','georgia'],
  accent:['school','iris','ocean','jade','berry','slate'],
  navigation:['ink','light'],
  spacing:['comfortable','compact'],
  corners:['soft','square'],
} as const;

export type Appearance={[K in keyof typeof choices]:(typeof choices)[K][number]};
export function appearanceOf(value:unknown):Appearance{
  const input=(value&&typeof value==='object'?value:{}) as Record<string,unknown>;
  return Object.fromEntries(Object.entries(choices).map(([key,options])=>
    [key,options.find(option=>option===input[key])??options[0]]
  )) as Appearance;
}

export function appearanceDocument(html:string,settings?:{appearance?:unknown}|null){
  const attrs=Object.entries(appearanceOf(settings?.appearance)).map(([k,v])=>' data-ui-'+k+'="'+v+'"').join('');
  return html.replace(/<html\b/,'<html'+attrs);
}
