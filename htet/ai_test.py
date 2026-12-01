# AI tools with a stubbed /api/ai (no Gemini call): why I lost marks, quiz, today's plan, explain -> doubtful keys. Run: uv run --with playwright python htet/ai_test.py <scratch dir>
import sys,json
from playwright.sync_api import sync_playwright
S=sys.argv[1];H=open('/Users/nikhilkoshal/Documents/preparation_app/public/index.html',encoding='utf8').read();seen=[]
QUIZ=json.dumps([{"q":f"Q{i}?","o":["a","b","c","d"],"a":2,"why":"because"} for i in range(5)])
def api(route):
    b=json.loads(route.request.post_data);seen.append(b.get('mode'))
    t={'review':'## What cost you marks\nGeometry.','plan':'## Today\n- **6 pm** Geometry','quiz':QUIZ,'explain':'## Answer\nB\nDoubtful key: C is right because test.'}.get(b.get('mode'),'ok')
    route.fulfill(status=200,content_type='application/json',body=json.dumps({'text':t}))
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True);g=b.new_page(viewport={'width':1280,'height':900});errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
    g.route('http://t.test/',lambda r:r.fulfill(status=200,content_type='text/html',body=H));g.route('http://t.test/api/ai',api)
    g.goto('http://t.test/');g.evaluate("U.key='k';saveUI()");g.reload()
    # mock with wrong answers -> result -> why I lost marks
    g.evaluate("act.start(2024)");g.wait_for_selector('.mock');g.evaluate("for(const i of S.cur.ids.slice(0,40))S.cur.ans[i]=1;save();finish()");g.wait_for_selector('text=Review answers')
    g.click('[data-act=aiwhy]');g.wait_for_selector('#side .ai-txt');assert 'Revise these topics' in g.inner_text('#side') and 'What cost you marks' in g.inner_text('#side');g.screenshot(path=S+'/ui2/ai_why.png')
    g.click('#side [data-act=topen]');assert g.evaluate('view')=='revt'
    # quiz on that topic page
    g.click('[data-act=aiquiz]');g.wait_for_selector('#qz0');g.click('#qz0 [data-v="0:1"]');assert 'Answer: B' in g.inner_text('#qz0');g.click('#qz1 [data-v="1:2"]');assert 'Correct' in g.inner_text('#qz1');g.screenshot(path=S+'/ui2/ai_quiz.png')
    # plan, cached
    g.evaluate("go('home')");g.click('[data-act=aiplan]');g.wait_for_selector('#side .ai-txt');n=seen.count('plan');g.keyboard.press('Escape');g.click('[data-act=aiplan]');g.wait_for_selector('#side .ai-txt');assert seen.count('plan')==n,'plan not cached';g.screenshot(path=S+'/ui2/ai_plan.png')
    # explain -> AI doubt flag -> keys page
    g.evaluate("act.view(2024)");g.click('#vq2024_63 [data-act=ai]');g.click('[data-act=aiex]');g.wait_for_timeout(300);assert g.evaluate("U.doubt['2024_63']").startswith('C is right')
    g.evaluate("go('prog')");g.click('[data-act=keys]');g.click('[data-act=kf][data-v=ai]');assert '2024_63' in g.evaluate("JSON.stringify(doubts().map(x=>x.q.i))") and 'AI: C is right' in g.inner_text('main');g.click('[data-act=kf][data-v=all]');print('doubtful',g.evaluate('doubts().length'));g.screenshot(path=S+'/ui2/ai_keys.png',full_page=False)
    print('modes',seen,'errors',errs);b.close()
