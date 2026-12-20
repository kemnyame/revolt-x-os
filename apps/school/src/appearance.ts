// Only these public design choices are copied to a school document.
export const choices={
  font:['dm-sans','inter','manrope','system','georgia'],
  accent:['school','iris','ocean','jade','berry','slate'],
  navigation:['ink','light'],
  spacing:['comfortable','compact'],
  corners:['soft','square'],
} as const;

export type Appearance={[K in keyof typeof choices]:(typeof choices)[K][number]};

// The same safe set of inks is used by the portal, the installed app and printed IDs.
export const schoolPalettes={
  school:{accent:'#086b5c',deep:'#103b38',light:'#70c8ac'},
  iris:{accent:'#5645d6',deep:'#3728a7',light:'#a89afa'},
  ocean:{accent:'#185aca',deep:'#113d90',light:'#7ebcff'},
  jade:{accent:'#067264',deep:'#004e49',light:'#71ddbe'},
  berry:{accent:'#a43267',deep:'#742050',light:'#f1a5cf'},
  slate:{accent:'#354461',deep:'#1d283e',light:'#99b0d8'},
} as const satisfies Record<Appearance['accent'],{accent:string;deep:string;light:string}>;

export function appearanceOf(value:unknown):Appearance{
  const input=(value&&typeof value==='object'?value:{}) as Record<string,unknown>;
  return Object.fromEntries(Object.entries(choices).map(([key,options])=>
    [key,options.find(option=>option===input[key])??options[0]]
  )) as Appearance;
}

export function appearanceDocument(html:string,settings?:{appearance?:unknown}|null){
  const appearance=appearanceOf(settings?.appearance);
  const attrs=Object.entries(appearance).map(([k,v])=>' data-ui-'+k+'="'+v+'"').join('');
  return html.replace(/<html\b/,'<html'+attrs)
    .replace(/<meta name="theme-color" content="[^"]*">/,'<meta name="theme-color" content="'+schoolPalettes[appearance.accent].accent+'">');
}

// Also cover older unscoped staff links and schools selected after a page opens.
export const applyAppearanceScript=String.raw`
function applySchoolAppearance(node,settings){
 if(!node||!node.setAttribute)return;
 var options=${JSON.stringify(choices)},colours=${JSON.stringify(schoolPalettes)};
 Object.keys(options).forEach(function(k){
   var v=settings&&settings[k];
   if(!options[k].includes(v))v=options[k][0];
   node.setAttribute('data-ui-'+k,v);
   if(k==='accent'&&node===document.documentElement&&document.querySelector){
     var meta=document.querySelector('meta[name="theme-color"]');
     if(meta)meta.setAttribute('content',colours[v].accent);
   }
 });
}
`;
