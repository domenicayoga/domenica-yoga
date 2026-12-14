import {test} from 'node:test';import assert from 'node:assert/strict';import {access,canWatch,publicLesson,clerkIssuer,DAY,isStudioAdmin} from '../worker/policy.mjs';
const e={starts_at:100,ends_at:100+90*DAY,revoked:0},l={id:6,unlock_day:7,video_uid:'secret',duration:30,title_en:'Lesson',text_en:'private text'};
test('Access blocked before start, after expiry or revocation',()=>{assert.equal(access(e,99),false);assert.equal(access(e,e.ends_at),false);assert.equal(access({...e,revoked:1},100),false);assert.equal(access(null,100),false);assert.equal(access(e,100),true)});
test('Drip schedule and unpublished lessons',()=>{assert.equal(canWatch(e,l,100+7*DAY-1),false);assert.equal(canWatch(e,l,100+7*DAY),true);assert.equal(canWatch(e,{...l,video_uid:null},100+7*DAY),false)});
test('Locked lessons leak neither text nor video ID',()=>{const p=publicLesson(l,e,100,new Set(),'en');assert.equal(p.available,false);assert.equal('text' in p,false);assert.equal('video_uid' in p,false);assert.equal(publicLesson(l,e,100+7*DAY,new Set([6]),'en').completed,true)});
test('Clerk issuer derivation and invalid keys',()=>{assert.equal(clerkIssuer('pk_live_'+btoa('clerk.domenicayoga.com$')),'https://clerk.domenicayoga.com');assert.throws(()=>clerkIssuer('bad'))});

test('Only server-managed private role grants studio access',()=>{assert.equal(isStudioAdmin({privateMetadata:{role:'admin'}}),true);for(const u of [null,{}, {publicMetadata:{role:'admin'}},{unsafeMetadata:{role:'admin'}},{privateMetadata:{role:'student'}}])assert.equal(isStudioAdmin(u),false)});
