import {describe,expect,test,vi} from 'vitest';
import {audit} from '../src/core/audit.js';
import {auditDisplay} from '../src/core/audit-view.js';

describe('OS audit trail',()=>{
  test('signs resolved actor and subject names instead of caller-supplied identities',async()=>{
    const query=vi.fn().mockResolvedValueOnce({rows:[{actor:'Test Operator',target:'Demo School',event_hash:null}]}).mockResolvedValue({rows:[]});
    await audit({query} as any,{organisationId:'org',actorUserId:'operator',action:'commercial.license.status_changed',
      resourceType:'saas_subscription',resourceId:'record',afterState:{status:'active'},metadata:{_audit:{actor:'wrong'}}});
    const [sql,values]=query.mock.calls[1]!;
    expect(sql).toMatch(/INSERT INTO audit_logs/);
    expect(JSON.parse(values[11])._audit).toEqual({actor:'Test Operator',target:'Demo School'});
    expect(values[15]).toMatch(/^[a-f0-9]{64}$/);
  });
  test('shows meaningful changes and omits sensitive payload fields',()=>{
    const r=auditDisplay({performed_by:'A',performed_on:'B',before_state:{status:'active',password_hash:'secret'},
      after_state:{status:'suspended',license_code:'secret',config:{token:'secret'},modules:['school.core']},
      metadata:{reason:'Requested by school',authorization:'secret'}});
    expect(r.changes).toContain('active → suspended');
    expect(r.changes).toContain('Requested by school');
    expect(r.changes).toContain('school.core');
    expect(JSON.stringify(r)).not.toContain('secret');
  });
});
