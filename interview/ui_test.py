"""Interview Prep UI test: serves public/ over http, stubs /api/ai and /api/interview-live, and replaces Gemini's WebSocket with a fake server.
Run: uv run --with playwright python interview/ui_test.py <screenshot dir>
Checks the workspace chooser (remember, ask once per launch, deep links), Learn and a lesson, Explain with AI, questions (answer, rating, grading),
a voice interview (question card from a tool call, a note, goAway -> resume with the handle, end -> debrief saved), and takes screenshots
of every screen at 390 and 1280 px, light and dark. Exits 1 on any page error or failed check."""
import sys,os,json,threading,http.server,functools,socketserver
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public');OUT=sys.argv[1] if len(sys.argv)>1 else 'iv-shots';os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start();BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
AI={'iv-explain':'## In one line\nKafka keeps order **within a partition**.\n\n```flow\nProducer -> Partition 0 -> Consumer A\n@hi Partition 0\n```\n\n## In the interview\n- Say "per partition".',
 'iv-quiz':json.dumps([{'q':'What decides the partition?','a':'The key hash, by default.'}]*5),
 'iv-grade':json.dumps({'score':3,'covered':['log'],'missing':['keys'],'better':'Order holds **per partition**.'}),
 'iv-practice':'Thanks. How would you keep events for one user in order?',
 'iv-debrief':json.dumps({'score':3.6,'dims':{'correctness':4,'depth':3,'structure':4,'communication':4,'examples':3},'strengths':['Clear on logs'],'gaps':['Key hashing'],'next':['Read Kafka partitions'],
   'items':[{'q':'How does Kafka keep order within a partition?','summary':'Append-only log read by offset.','score':4,'missing':['keys'],'better':'Order is per partition; use the key.','topic':'kafka'}]}),
 'iv-plan':'## Next hour\n- 20 min **Kafka**'}
FAKE_WS="""window.__ws=[];window.__tok=[];
class FakeWS{constructor(u){this.url=u;this.readyState=0;this.bufferedAmount=0;this.sent=[];__ws.push(this);setTimeout(()=>{this.readyState=1;this.onopen&&this.onopen()},20)}
 send(d){const m=JSON.parse(d);this.sent.push(m);if(m.setup)setTimeout(()=>this._r({setupComplete:{}}),20);
  const t=m.clientContent?.turns?.[0]?.parts?.[0]?.text||'';
  if(/\\[Start\\]/.test(t))setTimeout(()=>{this._r({sessionResumptionUpdate:{newHandle:'h-1',resumable:true}});
   this._r({toolCall:{functionCalls:[{id:'c1',name:'show_question',args:{text:'How does Kafka keep order within a partition?',topic_id:'kafka'}}]}});
   this._r({serverContent:{outputTranscription:{text:'Hi! How does Kafka keep order within a partition?'},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:btoa('\\0\\0'.repeat(2400))}}]}}});
   this._r({serverContent:{inputTranscription:{text:'Each partition is an append-only log and consumers read it in offset order, so order holds per partition.'}}});
   this._r({toolCall:{functionCalls:[{id:'c2',name:'note_answer',args:{score:4,covered:['append-only log'],missing:['key hashing']}}]}})},60)}
 _r(o){this.readyState===1&&this.onmessage&&this.onmessage({data:JSON.stringify(o)})}
 close(){this.readyState=3}}
FakeWS.CONNECTING=0;FakeWS.OPEN=1;FakeWS.CLOSING=2;FakeWS.CLOSED=3;window.WebSocket=FakeWS;"""
CALM='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
errs=[];fails=[]
def check(ok,msg):
    if not ok:fails.append(msg);print('FAIL',msg)
def stubs(ctx,tok):
    def ai(route):
        b=json.loads(route.request.post_data or '{}');t=AI.get(b.get('mode'),'ok')
        route.fulfill(status=200,content_type='application/json',body=json.dumps({'text':t}))
    def live(route):
        b=json.loads(route.request.post_data or '{}');tok.append(b)
        route.fulfill(status=200,content_type='application/json',body=json.dumps({'token':'t%d'%len(tok),'model':'models/gemini-4-live','tools':True,'durationSeconds':600}))
    ctx.route('**/api/ai',ai);ctx.route('**/api/interview-live',live)
    def sync(route):
        b=json.loads(route.request.post_data or '{}');b.pop('ws',None);sent.append(b)
        route.fulfill(status=200,content_type='application/json',body=json.dumps(b))
    sent=[];ctx.sent=sent;ctx.route('**/api/sync',sync)
def shot(g,name,full=True):
    g.add_style_tag(content=CALM);g.wait_for_timeout(250);g.screenshot(path=os.path.join(OUT,name+'.png'),full_page=full)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    for w,h,theme in((390,844,'light'),(1280,900,'light'),(390,844,'dark')):
        tok=[];c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,permissions=['microphone']);stubs(c,tok);c.add_init_script(FAKE_WS)
        c.add_init_script(f"if(!localStorage.getItem('htetmock-ui'))localStorage.setItem('htetmock-ui',JSON.stringify({{theme:'{theme}',workspace:'ask',key:'test-key'}}))")
        g=c.new_page();g.on('pageerror',lambda e:errs.append(f'{w}: {e}'));g.on('console',lambda m:errs.append(f'{w}: {m.text}') if m.type=='error' else None)
        T=f'{w}-{theme}'
        # chooser on launch, remember the choice
        g.goto(BASE);g.wait_for_selector('.chooser');shot(g,T+'-chooser')
        g.check('#wsrem');g.click('[data-act=wspick][data-v=interview]');g.wait_for_selector('.today')
        check(g.evaluate("U.workspace")=='interview','remember choice saves U.workspace')
        check(g.evaluate("document.documentElement.dataset.ws")=='iv','interview accent on')
        shot(g,T+'-today')
        # logo opens the switch sheet
        g.click('.topbar [data-act=wsmenu]' if w<768 else '.side [data-act=wsmenu]');g.wait_for_selector('#dlg[open] .wscard');shot(g,T+'-switch',False);g.evaluate("$('#dlg').close()")
        # Learn: subjects, a subject, a lesson (draft page), sections, AI
        g.evaluate("go('ivl')");g.wait_for_selector('.mods');shot(g,T+'-learn')
        g.evaluate("go('ivl','distributed')");g.wait_for_selector('.secs .trow');shot(g,T+'-subject')
        g.evaluate("go('ivl','kafka')");g.wait_for_selector('.notes h2,.notes .sec,.notes figure.dg svg',timeout=8000);g.wait_for_timeout(300)
        check(g.evaluate("!!document.querySelector('.notes figure.dg svg')"),'draft diagram drawn')
        shot(g,T+'-topic')
        g.click('[data-act=ivai][data-v=kafka] >> nth=0');g.click('[data-act=ivaim][data-v=iv-explain]');g.wait_for_selector('#aiout .ai-txt');g.wait_for_timeout(300)
        check(g.evaluate("!!document.querySelector('#aiout figure.dg svg')"),'AI flow block drawn as a diagram');shot(g,T+'-ai',False)
        g.click('[data-act=ivaim][data-v=iv-quiz]');g.wait_for_selector('#aiout .ivquiz');g.evaluate('closeSide()')
        # a question: show the answer, rate it; then grade another
        g.click('.ivq >> nth=0');g.wait_for_selector('.ivq[open] [data-act=ivshow]');g.click('.ivq[open] [data-act=ivshow]');g.wait_for_selector('.ivq[open] .ivrate button')
        shot(g,T+'-question');g.click('.ivq[open] [data-act=ivrate] >> nth=2')
        check(g.evaluate("Object.keys(IS.srs).length")==1,'rating saved for spaced review')
        q2=g.locator('.ivq').nth(1);q2.locator('summary').click();q2.locator('[data-act=ivgrade]').click();q2.locator('.ivgf textarea').fill('Kafka keeps order inside a partition because it is a log.')
        g.click('[data-act=ivgradego]');g.wait_for_selector('.ivgrade');check(g.evaluate("Object.keys(IS.srs).length")==2,'grade rates the question')
        # Questions tab, projects, progress, settings
        g.evaluate("go('ivq')");g.wait_for_selector('#ivql .ivq');g.fill('#ivqt','kafka');g.wait_for_timeout(200);check(g.evaluate("document.querySelectorAll('#ivql .ivq').length")>=3,'search matches topic titles');check(g.evaluate("!document.querySelector('#ivqmore button')"),'no more button for a short list');shot(g,T+'-questions')
        g.evaluate("go('ivp')");g.wait_for_selector('.ivproj');shot(g,T+'-projects')
        g.evaluate("go('ivs')");g.wait_for_selector('#ivkey');shot(g,T+'-settings')
        # voice interview with the fake socket
        g.evaluate("go('ivlive','kafka')");g.wait_for_selector('.lvstart');shot(g,T+'-livestart')
        g.click('[data-act=ivvoice]');g.wait_for_selector('.live');g.wait_for_function("document.querySelector('#lvqt')?.textContent.includes('Kafka')",timeout=8000)
        check(g.evaluate("activeInterview.notes.length")==1,'note_answer recorded')
        check(g.evaluate("__ws[0].sent.some(m=>m.toolResponse)"),'tool calls answered')
        check(tok and tok[0].get('round')=='concept' and tok[0].get('mins')==10,'token request carries round and length')
        g.wait_for_timeout(200);shot(g,T+'-live',False)
        g.evaluate("__ws[0]._r({goAway:{timeLeft:'5s'}})");g.wait_for_function("__ws.length===2&&activeInterview?.socket===__ws[1]",timeout=8000)
        check(len(tok)==2 and tok[1].get('handle')=='h-1','resume token carries the handle')
        check(g.evaluate("__ws[0].readyState")==3,'old socket closed after resume')
        g.click('[data-act=lvend]');g.wait_for_selector('.ivdims',timeout=8000);shot(g,T+'-debrief')
        check(g.evaluate("IS.mocks.length")==1,'mock saved');g.evaluate("go('ivg')");g.wait_for_selector('.ivmk');shot(g,T+'-progress')
        # typed interview
        g.evaluate("go('ivlive','rate-limiting')");g.click('[data-act=ivtext]');g.wait_for_selector('#lvans');g.wait_for_function("document.querySelector('#lvcap')?.textContent.includes('user')",timeout=8000)
        g.fill('#lvans','Per user key in Redis with a token bucket.');g.click('[data-act=lvsend]');g.wait_for_timeout(300)
        check(g.evaluate("activeInterview.turns.length")>=3,'typed turns');g.evaluate("leaveInterview();go('iv')")
        # ask once per launch: a reload in the same tab keeps the session's choice; a deep link skips the chooser
        g.evaluate("U.workspace='ask';saveUI();sessionStorage.clear()");g.goto(BASE+'#ivl/rag');g.wait_for_selector('.topic h1');check('RAG' in g.inner_text('.topic h1'),'deep link skips the chooser')
        g.goto(BASE);g.wait_for_selector('.chooser');g.click('[data-act=wspick][data-v=htet]');g.wait_for_selector('.today')
        g.goto(BASE);g.wait_for_timeout(500);check(g.evaluate("view")=='today','asked once per launch, not on reload')
        g.evaluate("go('ivl','kafka')");g.wait_for_timeout(300);g.evaluate("ivSync()");g.wait_for_function("ivSyncMsg.startsWith('Last synced')",timeout=8000)
        iv=[x for x in c.sent if 'srs' in x];check(iv and all('transcript' not in m for m in iv[-1]['mocks']),'interview sync sends progress without transcripts')
        c.close()
    b.close()
srv.shutdown()
errs=[e for e in errs if 'favicon' not in e]
print('errors',errs);print('failed',fails)
if errs or fails:sys.exit(1)
print('ok',len(os.listdir(OUT)),'screenshots')
