"""End-to-end check of MindBuddy in a real browser.

Needs: pip install playwright, Chrome, and the dev server running with a test database:
  DATABASE_URL=postgres://... npm run dev
Then: python3 tests/e2e/run.py
It creates and deletes a test account, so never point it at a production database.
"""
import asyncio,json,sys
from playwright.async_api import async_playwright, expect
B='http://localhost:5173'; ok=0; bad=[]
def check(n,c,extra=''):
    global ok
    print(('PASS ' if c else 'FAIL ')+n,extra if not c else ''); 
    if c: ok+=1
    else: bad.append(n)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        A=await b.new_context(viewport={'width':1280,'height':800},reduced_motion='reduce',accept_downloads=True); g=await A.new_page(); errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)))
        g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        await g.goto(B+'/icon.svg'); await g.evaluate("localStorage.mb_moods=JSON.stringify([{m:'good',t:Date.now()-864e5},{m:'sad',t:Date.now()-36e5}]);localStorage.mb_goals='{\"water\":true}';localStorage.mb_theme='dark'")
        await g.goto(B+'/#mood'); await g.wait_for_url('**/app')
        await expect(g.get_by_text('Last time you checked in')).to_contain_text('sad'); check('v1 link and v1 moods carried over',True)
        check('v1 goal carried over',await g.get_by_label('Drink water').first.is_checked()); check('v1 theme kept',await g.evaluate("document.documentElement.dataset.theme")=='dark')
        await g.get_by_role('button',name='Stressed',exact=True).click(); await g.get_by_role('button',name='Studies').click(); await g.get_by_placeholder('Want to say more? Only you will see it.').fill('Lab viva tomorrow')
        await g.get_by_label('Exercise').first.check(); await g.get_by_role('button',name='Add your own').click(); await g.get_by_label('New habit').fill('Call Amma'); await g.keyboard.press('Enter')
        await g.reload(); await expect(g.get_by_text('Studies. Lab viva tomorrow')).to_be_visible(); check('mood, tag and note persist',True)
        check('habit and new habit persist',await g.get_by_label('Exercise').first.is_checked() and await g.get_by_label('Call Amma').first.is_visible())
        await g.get_by_role('button',name='Remove Call Amma').click(); await g.get_by_role('button',name='Undo').click(); await expect(g.get_by_label('Call Amma').first).to_be_visible(); check('undo brings a habit back',True)
        v1=await g.evaluate("JSON.parse(localStorage.mb_moods).length"); check('v1 storage untouched',v1==2)
        await g.get_by_role('button',name='Save',exact=True).click(); await expect(g.get_by_role('button',name='Saved')).to_be_visible(); check('thought saves',True)
        for l in ['Meditate','Sleep 8 hours','Call Amma']: await g.get_by_role('checkbox',name=l).check()
        await expect(g.get_by_text('Look at you, all done!')).to_be_visible(); await g.wait_for_selector('.lottie svg'); check('celebration appears with Lottie',True)
        await g.goto(B+'/app/journal'); await g.get_by_label('Journal entry').fill('First line here\nand more'); await expect(g.get_by_text('Saved',exact=True)).to_be_visible(); await g.get_by_label('Journal entry').press_sequentially(' plus'); await g.wait_for_timeout(900); await g.reload()
        await g.get_by_role('button',name='First line here').click(); check('journal persists as one entry',(await g.get_by_label('Journal entry').input_value()).endswith('and more plus') and await g.locator('.entry').count()==1)
        await g.get_by_role('button',name='Delete this page').click(); check('journal deletes',await g.locator('.entry').count()==0); await g.get_by_role('button',name='Undo').click(); await expect(g.locator('.entry')).to_have_count(1); check('journal undo',True)
        await g.get_by_label('Journal entry').fill('Leaving quickly'); await g.get_by_role('link',name='Insights').first.click(); await g.get_by_role('link',name='Journal').click(); await expect(g.locator('.entry')).to_have_count(2); check('unsaved text is kept when leaving',True)
        await g.goto(B+'/app/talk'); box=g.get_by_label('Your message'); await box.fill('worried about my exam'); await box.press('Enter'); await expect(g.locator('.msg.nim')).to_have_count(2,timeout=4000); check('Nim replies on device',True)
        await box.fill('I don’t want to be here anymore'); await box.press('Enter'); await expect(g.locator('.msg a[href="tel:14416"]')).to_be_visible(); check('crisis message shows helplines at once',True)
        await g.get_by_role('button',name='I need help').first.click(); await expect(g.get_by_role('dialog')).to_contain_text('112'); await g.keyboard.press('Escape'); check('help dialog opens and closes by keyboard',await g.get_by_role('dialog').count()==0)
        await g.goto(B+'/app/breathe'); await g.get_by_role('button',name='Start',exact=True).click(); await expect(g.locator('.word')).to_have_text('Breathe in'); await expect(g.locator('.word')).to_have_text('Breathe out',timeout=7000); await g.wait_for_timeout(16000); await g.get_by_role('button',name='Stop').click(); await expect(g.locator('.cue')).to_contain_text('How do you feel?'); check('breathing guide runs and records',True)
        await g.goto(B+'/app/meditate'); await g.get_by_role('button',name='Night rain').click(); await expect(g.get_by_role('timer')).to_be_visible(); await g.wait_for_timeout(2500); t=await g.get_by_role('timer').inner_text(); await g.get_by_role('button',name='Pause').click(); await g.get_by_role('button',name='Leave').click(); await expect(g.locator('dialog.sit')).to_have_count(0); check('meditation runs and closes',t<'2:00',t)
        await g.goto(B+'/app/insights'); await expect(g.locator('.chart circle').first).to_be_visible(); await g.locator('.chart svg').focus(); await g.keyboard.press('ArrowLeft'); await expect(g.locator('.tip')).to_be_visible(); n=await g.locator('.view h2').first.inner_text(); check('insights use real entries',await g.get_by_text('3 check-ins on').count()==1,n)
        # accounts, two devices: join on the first, sign in on the second
        pw='four quiet clouds drift'
        async def fill(x,**k):
            for label,v in k.items(): await x.get_by_label({'email':'Email','pw':'Password','again':'Same password again'}[label],exact=True).fill(v)
        await g.get_by_role('link',name='Sign in').first.click(); await expect(g).to_have_url(B+'/signin'); await g.get_by_role('link',name='Sign up').click(); await expect(g).to_have_url(B+'/signup')
        await g.get_by_role('button',name='Create account').click(); await expect(g.get_by_text("We'll need your email")).to_be_visible(); check('empty form points at the first problem',await g.evaluate("document.activeElement.name")=='email')
        await fill(g,email='Shreeya.Test@example.com',pw='short',again='other'); await g.get_by_label('Email').focus(); await expect(g.get_by_text('7 more characters to go')).to_be_visible(); await expect(g.get_by_text("don't match yet")).to_be_visible(); check('form explains what to fix',True)
        await g.get_by_role('button',name='Show password',exact=True).click(); check('password can be shown and hidden',await g.get_by_label('Password',exact=True).get_attribute('type')=='text'); await g.get_by_role('button',name='Show password',exact=True).click()
        await fill(g,pw=pw,again=pw); await expect(g.locator('.sign')).to_have_attribute('data-mood','happy'); await g.get_by_role('button',name='Create account').click(); await expect(g).to_have_url(B+'/app',timeout=20000); check('account created',True)
        await g.goto(B+'/app/settings'); await expect(g.get_by_text('Synced as shreeya.test@example.com')).to_be_visible(timeout=20000); await expect(g.get_by_text('Last synced')).to_be_visible(); check('account stays signed in after a reload, and synced',True)
        C=await b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce'); h=await C.new_page(); await h.goto(B+'/'); await h.get_by_role('link',name='Sign in').click(); await expect(h.get_by_role('heading',name='Hey, welcome back')).to_be_visible(); check('sign in is reachable from the home page and the app',True)
        await fill(h,email='shreeya.test@example.com',pw='not the right one'); await h.get_by_role('button',name='Sign in').click(); await expect(h.get_by_role('alert')).to_contain_text("don't match",timeout=20000); check('wrong password refused',True)
        await fill(h,pw=pw); await h.get_by_role('button',name='Sign in').click(); await expect(h).to_have_url(B+'/app',timeout=20000); await h.goto(B+'/app/journal'); await expect(h.locator('.entry')).to_have_count(2); check('second device receives entries',True)
        await h.goto(B+'/app'); await h.get_by_role('button',name='Happy',exact=True).click(); await h.wait_for_timeout(4000); await g.get_by_role('button',name='Sync now').click(); await g.wait_for_timeout(2500); await g.goto(B+'/app'); await expect(g.get_by_text('Last time you checked in')).to_contain_text('happy'); check('first device receives the new mood',True)
        ck=[c for c in await A.cookies() if 'session' in c['name']][0]; check('session cookie hidden from scripts',ck['httpOnly'] and ck['sameSite']=='Strict')
        await g.goto(B+'/app/settings')
        async with g.expect_download() as d: await g.get_by_role('button',name='Download a backup').click()
        path=await (await d.value).path(); check('backup downloads',len(json.load(open(path))['moods'])==4)
        # new password, then sign out in both ways
        new='slow rain on warm tin'; await g.get_by_role('button',name='Change password').click(); await g.get_by_label('Current password',exact=True).fill('nope nope nope'); await g.get_by_label('New password',exact=True).fill(new); await g.get_by_label('New password again',exact=True).fill(new); await g.get_by_role('button',name='Save new password').click(); await expect(g.get_by_role('alert')).to_contain_text('not your current password',timeout=20000); check('password change needs the current one',True)
        await g.get_by_label('Current password',exact=True).fill(pw); await g.get_by_role('button',name='Save new password').click(); await expect(g.get_by_text('New password saved')).to_be_visible(timeout=20000); check('password changed',True)
        await h.goto(B+'/app/settings'); await expect(h.get_by_text("You've been signed out")).to_be_visible(timeout=10000); check('other devices are signed out',True)
        await g.get_by_role('button',name='Sign out').last.click(); await g.get_by_role('button',name='Sign out and clear this device').click(); await expect(g.get_by_role('link',name='Create an account')).to_be_visible(timeout=20000); await expect(g.get_by_text('you have 0 check-ins')).to_be_visible(); check('sign out can clear the device',len([c for c in await A.cookies() if 'session' in c['name']])==0)
        await g.goto(B+'/signin'); await fill(g,email='shreeya.test@example.com',pw=new); await g.get_by_role('button',name='Sign in').click(); await expect(g).to_have_url(B+'/app',timeout=20000); await g.goto(B+'/app/settings'); await expect(g.get_by_text('you have 4 check-ins')).to_be_visible(timeout=20000); check('entries come back with the new password',True)
        await g.get_by_role('button',name='Sign out').last.click(); await g.get_by_role('dialog').get_by_role('button',name='Sign out',exact=True).click(); await expect(g.get_by_role('link',name='Create an account')).to_be_visible(timeout=20000); await expect(g.get_by_text('you have 4 check-ins')).to_be_visible(); check('plain sign out keeps entries on the device',True)
        await g.goto(B+'/signup'); await fill(g,email='someone.else@example.com',pw=pw,again=pw); await g.get_by_role('button',name='Create account').click(); await expect(g.get_by_role('alert')).to_contain_text("someone else's entries"); await g.get_by_role('button',name='Clear them and use only mine').click(); await expect(g).to_have_url(B+'/app',timeout=20000); await g.goto(B+'/app/settings'); await expect(g.get_by_text('you have 0 check-ins')).to_be_visible(); check("two people's entries are never mixed silently",True)
        await g.get_by_role('button',name='Delete account').click(); await g.get_by_label('Your password',exact=True).fill(pw); await g.get_by_role('button',name='Delete account for good').click(); await expect(g.get_by_role('link',name='Create an account')).to_be_visible(timeout=20000); check('account deletion',True)
        await g.get_by_role('button',name='Erase this device').click(); await g.get_by_role('button',name='Yes, erase it all').click(); await g.goto(B+'/app/insights'); await expect(g.get_by_text('Nothing here yet')).to_be_visible(); await g.goto(B+'/app/settings')
        await g.locator('input[type=file]').set_input_files({'name':'b.json','mimeType':'application/json','buffer':open(path,'rb').read()}); await expect(g.get_by_text('That brought in')).to_contain_text('6 new'); check('erase, then restore from backup',True)
        await g.goto(B+'/'); await g.get_by_role('button',name='Sad').click(); await expect(g.locator('.land')).to_have_attribute('data-mood','sad'); check('landing mood picker changes the weather',True); await g.get_by_label('Name').fill('Asha'); await g.get_by_label('Email').fill('asha@example.com'); await g.get_by_label('Message').fill('Love Nim'); await g.get_by_role('button',name='Send message').click(); await expect(g.get_by_text('Got it! Thanks')).to_be_visible(); check('contact form delivers',True)
        await g.goto(B+'/'); await g.get_by_role('link',name='Sources').click(); await expect(g.get_by_role('heading',name='Where all this comes from')).to_be_visible(); check('sources page',await g.locator('.credits li').count()>=17)
        X=await b.new_context(); x=await X.new_page(); await x.route('**/api/health',lambda r:r.fulfill(json={'accounts':False,'contact':False,'companion':False})); await x.goto(B+'/signup'); await expect(x.get_by_text("Accounts aren't switched on just yet")).to_be_visible(); check('sign up is honest when accounts are off',await x.get_by_role('button',name='Create account').count()==0)
        await x.unroute('**/api/health'); await x.route('**/api/**',lambda r:r.abort()); await x.goto(B+'/signin'); await expect(x.get_by_role('button',name='Try again')).to_be_visible(); await x.unroute('**/api/**'); await x.get_by_role('button',name='Try again').click(); await expect(x.get_by_role('button',name='Sign in')).to_be_visible(); check('sign in recovers when the server is back',True)
        await x.route('**/pages/Learn.tsx*',lambda r:r.abort()); await x.goto(B+'/app/learn'); await expect(x.get_by_text('that page tripped over')).to_be_visible(timeout=15000); check('a page that fails to load says so',True); await X.close()
        await g.goto(B+'/nope'); await expect(g.get_by_role('heading',name='Nothing here but sky')).to_be_visible(); check('missing page',True)
        wide=[]
        for w in [320,390,768,1024]:
            N=await b.new_context(viewport={'width':w,'height':760},reduced_motion='reduce'); q=await N.new_page()
            for u in ['/','/signin','/signup','/sources','/privacy','/app','/app/breathe','/app/meditate','/app/journal','/app/talk','/app/insights','/app/learn','/app/settings']:
                await q.goto(B+u); await q.wait_for_timeout(500)
                if await q.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')>0: wide.append(f'{w}{u}')
            await N.close()
        check('nothing scrolls sideways, 320 to 1024 px',not wide,' '.join(wide))
        axe=open('node_modules/axe-core/axe.min.js').read()
        for theme in ['light','dark']:
          for u in ['/','/app','/app/breathe','/app/meditate','/app/journal','/app/talk','/app/insights','/app/learn','/app/learn/sleep-wellness','/app/settings','/signin','/signup','/sources','/privacy']:
            await g.evaluate(f"localStorage.mb_theme='{theme}'"); await g.goto(B+u); await g.wait_for_timeout(1500); await g.evaluate(axe)
            r=await g.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+' x'+v.nodes.length+' '+v.nodes[0].target+' '+(v.nodes[0].any[0]?.message||'').slice(0,140)))")
            check(f'accessibility {theme} {u}',not r,r)
        check('no page errors',not errs,errs[:5]); await b.close()
    print(ok,'passed',len(bad),'failed',bad)
asyncio.run(main()); sys.exit(1 if bad else 0)
