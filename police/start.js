// Haryana Police page: the exam screens only (no Interview Prep), so its hooks in the shared code do nothing here.
function leaveInterview(){}
function startWorkspace(){if(!location.hash){view='today';arg=null}render();sync()}
addEventListener('hashchange',()=>{if(location.hash.startsWith('#setup=')){location.reload();return}closeSide();clearInterval(tick);tick=null;readAppRoute();startWorkspace();scrollTo(0,0)});
