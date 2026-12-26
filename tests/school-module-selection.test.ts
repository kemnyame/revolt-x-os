import {describe, expect, test, vi} from 'vitest';
import {effectiveModules, validateSelection} from '../src/routes/school-modules.js';
import {prepareDatabase} from '../src/db/readiness.js';

const item=(name:string, deps:string[], included:boolean, override:boolean|null=null)=>({
  id:name, module_key:'school.'+name, name, dependency_keys:deps.map(key=>'school.'+key),
  is_core:name==='core', is_active:true, included, override
});
const base=['school.core','school.students'];
const rows=[
  item('core',[],true),item('students',['core'],true),item('fees',['students'],false,true),
  item('payments',['fees'],false),item('attendance',['students'],true,false)
];

describe('School module catalogue',()=>{
  test('overrides support both plan exclusions and additional features',()=>{
    expect(effectiveModules(rows)).toEqual([...base,'school.fees']);
    expect(effectiveModules(rows,true)).toEqual([...base,'school.attendance']);
    expect(validateSelection(rows,['school.fees',...base])).toEqual([...base,'school.fees']);
  });
  test('core is sufficient and cannot be removed',()=>{
    expect(validateSelection(rows,['school.core'])).toEqual(['school.core']);
    expect(()=>validateSelection(rows,['school.students'])).toThrow(/must remain enabled/);
  });
  test('rejects duplicate, unknown and inactive choices',()=>{
    expect(()=>validateSelection(rows,[...base,'school.students'])).toThrow(/more than once/);
    expect(()=>validateSelection(rows,[...base,'school.unknown'])).toThrow(/unavailable/);
    expect(()=>validateSelection(rows.map(m=>m.name==='students'?{...m,is_active:false}:m),base)).toThrow(/unavailable/);
  });
  test('removes inherited and transitive privileges with missing dependencies',()=>{
    const broken=[item('payments',['fees'],true),item('fees',['students'],true),
      item('students',['core'],false),item('core',[],true,false)];
    expect(effectiveModules(broken)).toEqual(['school.core']);
    expect(()=>validateSelection(rows,[...base,'school.payments'])).toThrow(/requires fees/);
  });
  test('bootstrap retries temporary disconnects but surfaces invalid schema',async()=>{
    const pause=vi.fn(async (_ms:number)=>{});
    const action=vi.fn().mockRejectedValueOnce({code:'ECONNREFUSED'}).mockResolvedValue(undefined);
    await prepareDatabase(action,pause);
    expect(action).toHaveBeenCalledTimes(2);
    expect(pause).toHaveBeenCalledWith(1000);
    const broken=vi.fn().mockRejectedValue({code:'42P01'});
    await expect(prepareDatabase(broken,pause)).rejects.toMatchObject({code:'42P01'});
    expect(broken).toHaveBeenCalledTimes(1);
  });
});
