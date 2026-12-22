import test from 'node:test';
import assert from 'node:assert/strict';
import {ANATOMY_MODELS,SEED_MODELS} from '../src/data/anatomyModels.ts';
import {TOPIC_MODEL_MAP} from '../src/data/topicModelMap.ts';

test('curriculum references resolve to catalog models without sample stand-ins',()=>{
  const models=[...ANATOMY_MODELS,...SEED_MODELS];
  const ids=new Set(models.map(m=>m.id));
  for(const id of Object.values(TOPIC_MODEL_MAP).flat()) assert.ok(ids.has(id),id);
  for(const m of models){
    const url=m.fileUrl||m.embedUrl;
    assert.ok(url,m.id);
    assert.doesNotMatch(url,/Astronaut[.]glb|LeePerrySmith|Lantern[.]glb/);
  }
});
