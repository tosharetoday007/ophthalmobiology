/* ============================================================
   Ophthalmobiology.com AI Widget JS
   Prefix: ob-  |  ID: obAiWidget
   Topic: Ophthalmology, eye research, scientific papers
   Amazon tag: latestfotocom-20
============================================================ */
(function(){

  var AFFILIATE_TAG = 'latestfotocom-20';
  var PROXY_URL = 'https://script.google.com/macros/s/AKfycbwX5TIkIg55a0aM5cDv7ESS20xlBiC6qPc0ZEVuifSLVm6BnlkKuf0jo-JPIflccPCY/exec';

  /* ============================================================
     STEP 1 - Read page context
  ============================================================ */
  function getPageContext(){
    var title = '';
    var titleEl = document.querySelector('.post-title') ||
                  document.querySelector('h1.entry-title') ||
                  document.querySelector('h3.post-title') ||
                  document.querySelector('h1') ||
                  document.querySelector('title');
    if(titleEl){ title = titleEl.textContent.trim(); }

    var labelEls = document.querySelectorAll('.post-labels a, .labels a, a[rel="tag"]');
    var labels = [];
    for(var i = 0; i < labelEls.length; i++){
      labels.push(labelEls[i].textContent.trim());
    }

    var bodyText = '';
    var bodyEl = document.querySelector('.post-body') ||
                 document.querySelector('.entry-content') ||
                 document.querySelector('article');
    if(bodyEl){ bodyText = bodyEl.textContent.replace(/\s+/g,' ').trim().substring(0, 600); }

    return { title: title, labels: labels, body: bodyText };
  }

  /* ============================================================
     STEP 2 - Call proxy
  ============================================================ */
  function callProxy(systemPrompt, userMessage, callback){
    fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        system: systemPrompt,
        max_tokens: 400,
        messages: [{ role: 'user', content: userMessage }],
        origin: window.location.hostname
      })
    }).then(function(r){ return r.json(); })
    .then(function(data){
      if(data && data.content && data.content[0]){
        callback(null, data.content[0].text);
      } else {
        callback('No response', null);
      }
    }).catch(function(err){ callback(err, null); });
  }

  /* ============================================================
     STEP 3 - Build widget shell
  ============================================================ */
  function buildWidget(){
    var ctx = getPageContext();
    var topicHint = ctx.title ? ' about "' + ctx.title + '"' : '';

    var wrap = document.getElementById('obAiWidget');
    if(!wrap){ return; }

    wrap.innerHTML =
      '<div class="ob-ai-header">' +
        '<div class="ob-ai-avatar">&#128065;</div>' +
        '<div class="ob-ai-header-text">' +
          '<h3>Ask the Ophthalmobiology AI Assistant</h3>' +
          '<p>Your AI guide for eye research, clinical studies &amp; ophthalmology</p>' +
        '</div>' +
        '<div class="ob-ai-status"><div class="ob-ai-dot"></div> Online</div>' +
      '</div>' +
      '<div class="ob-suggestions">' +
        '<span class="ob-sug-label">&#128270; Questions about this article</span>' +
        '<div class="ob-sug-pills" id="obSugPills"><span class="ob-sug-pill" style="opacity:0.5">Loading questions&#8230;</span></div>' +
      '</div>' +
      '<div class="ob-chat-area" id="obChatArea">' +
        '<div class="ob-msg ai">' +
          '<div class="ob-msg-avatar">&#128065;</div>' +
          '<div class="ob-msg-bubble">' +
            '&#128075; <strong>Hello! I am the Ophthalmobiology AI Assistant.</strong><br/><br/>' +
            'I have read the article' + topicHint + '. Ask me anything about ophthalmology, eye diseases, research methods, clinical trials, or vision science. I will also suggest helpful books and resources! &#128270;' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ob-input-wrap">' +
        '<div class="ob-input-row">' +
          '<textarea class="ob-input" id="obInput" placeholder="Ask about eye diseases, research methods, clinical studies&#8230;" rows="1"></textarea>' +
          '<button class="ob-send-btn" id="obSendBtn" title="Send">&#10148;</button>' +
        '</div>' +
      '</div>' +
      '<p class="ob-disclaimer">&#9888; This AI provides general scientific information only. Always consult peer-reviewed literature and qualified ophthalmologists for clinical decisions.</p>';

    loadDynamicQuestions(ctx);

    document.getElementById('obSendBtn').addEventListener('click', function(){
      sendMessage(document.getElementById('obInput').value.trim());
    });
    document.getElementById('obInput').addEventListener('keydown', function(e){
      if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); sendMessage(this.value.trim()); }
    });
    document.getElementById('obInput').addEventListener('input', function(){
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });
    document.getElementById('obSugPills').addEventListener('click', function(e){
      if(e.target.className.indexOf('ob-sug-pill') !== -1){ sendMessage(e.target.textContent); }
    });
  }

  /* ============================================================
     STEP 4 - Load questions dynamically from Groq
  ============================================================ */
  function loadDynamicQuestions(ctx){
    var systemPrompt =
      'You are a question generator for an ophthalmology and eye science research website. ' +
      'Given an article title, labels and excerpt, generate exactly 6 short natural questions a researcher or reader would ask after reading this article. ' +
      'Questions must be directly about the article topic. ' +
      'If about glaucoma - all 6 questions about glaucoma. ' +
      'If about retinal detachment - all 6 about retinal detachment. ' +
      'If about LASIK - all 6 about LASIK. ' +
      'If about macular degeneration - all 6 about macular degeneration. ' +
      'If about a specific study or clinical trial - all 6 about that study. ' +
      'Keep each question under 12 words. ' +
      'Return ONLY a JSON array of 6 strings. No explanation. No markdown. Example: ' +
      '["Question 1?","Question 2?","Question 3?","Question 4?","Question 5?","Question 6?"]';

    var userMsg =
      'Article title: ' + ctx.title + '\n' +
      'Labels: ' + ctx.labels.join(', ') + '\n' +
      'Excerpt: ' + ctx.body.substring(0, 300);

    callProxy(systemPrompt, userMsg, function(err, response){
      var pills = document.getElementById('obSugPills');
      if(!pills){ return; }
      if(err || !response){
        pills.innerHTML = '<span class="ob-sug-pill">Tell me about ' + ctx.title + '</span>';
        return;
      }
      try {
        var clean = response.trim().replace(/```json|```/g,'').trim();
        var questions = JSON.parse(clean);
        if(!Array.isArray(questions)){ throw new Error('Not array'); }
        var html = '';
        for(var i = 0; i < questions.length && i < 6; i++){
          html += '<span class="ob-sug-pill">' + questions[i] + '</span>';
        }
        pills.innerHTML = html;
      } catch(e){
        pills.innerHTML = '<span class="ob-sug-pill">Tell me more about ' + ctx.title + '</span>';
      }
    });
  }

  /* ============================================================
     STEP 5 - Amazon ophthalmology book keywords from Groq
  ============================================================ */
  function amazonUrl(keyword){
    return 'https://www.amazon.com/s?k=' + encodeURIComponent(keyword.trim()) + '&tag=' + AFFILIATE_TAG;
  }

  function getAmazonKeywords(aiText, userQuestion, ctx, callback){
    var systemPrompt =
      'You are an Amazon book and resource keyword generator for an ophthalmology research website. ' +
      'Given an article topic and an AI answer, generate 2 Amazon search keywords for ophthalmology books, medical textbooks, or eye care resources directly related to the topic. ' +
      'If article is about glaucoma - return glaucoma book keywords. ' +
      'If about retina or macular degeneration - return retina textbook keywords. ' +
      'If about LASIK or refractive surgery - return refractive surgery book keywords. ' +
      'If about a clinical study - return relevant ophthalmology reference book keywords. ' +
      'Keep each keyword under 6 words. ' +
      'Return ONLY a JSON array of 2 strings. No explanation. No markdown. Example: ' +
      '["clinical ophthalmology kanski book","glaucoma diagnosis treatment textbook"]';

    var userMsg =
      'Article title: ' + ctx.title + '\n' +
      'Labels: ' + ctx.labels.join(', ') + '\n' +
      'User question: ' + userQuestion + '\n' +
      'AI answer summary: ' + aiText.substring(0, 200);

    callProxy(systemPrompt, userMsg, function(err, response){
      if(err || !response){
        callback([ctx.title + ' ophthalmology book']);
        return;
      }
      try {
        var clean = response.trim().replace(/```json|```/g,'').trim();
        var keywords = JSON.parse(clean);
        if(!Array.isArray(keywords) || keywords.length === 0){ throw new Error('Bad array'); }
        callback(keywords.slice(0, 2));
      } catch(e){
        callback([ctx.title + ' ophthalmology book']);
      }
    });
  }

  function buildProductCards(keywords){
    if(!keywords || keywords.length === 0){ return ''; }
    var html = '<div class="ob-products">';
    for(var i = 0; i < keywords.length; i++){
      var kw = keywords[i];
      var displayName = kw.replace(/\b\w/g, function(c){ return c.toUpperCase(); });
      html += '<a href="' + amazonUrl(kw) + '" target="_blank" rel="noopener" class="ob-product-card">';
      html += '<span class="ob-product-icon">&#128218;</span>';
      html += '<div class="ob-product-info"><span class="ob-product-name">' + displayName + '</span></div>';
      html += '<span class="ob-product-cta">View &rarr;</span></a>';
    }
    html += '</div>';
    return html;
  }

  /* ============================================================
     STEP 6 - Chat logic
  ============================================================ */
  function addMsg(role, html){
    var area = document.getElementById('obChatArea');
    var div = document.createElement('div');
    div.className = 'ob-msg ' + role;
    var icon = (role === 'ai') ? '&#128065;' : '&#128100;';
    div.innerHTML = '<div class="ob-msg-avatar">' + icon + '</div><div class="ob-msg-bubble">' + html + '</div>';
    area.appendChild(div);
    area.scrollTop = area.scrollHeight;
    return div;
  }

  function showTyping(){
    var area = document.getElementById('obChatArea');
    var div = document.createElement('div');
    div.className = 'ob-msg ai ob-typing';
    div.id = 'obTyping';
    div.innerHTML = '<div class="ob-msg-avatar">&#128065;</div><div class="ob-msg-bubble"><div class="ob-typing-dots"><span></span><span></span><span></span></div></div>';
    area.appendChild(div);
    area.scrollTop = area.scrollHeight;
  }

  function removeTyping(){
    var t = document.getElementById('obTyping');
    if(t){ t.parentNode.removeChild(t); }
  }

  function callAI(userMessage, ctx){
    var systemPrompt =
      'You are the Ophthalmobiology AI Assistant on ophthalmobiology.com. ' +
      'You are a knowledgeable and friendly scientific assistant specializing in ophthalmology, eye biology, and vision science. ' +
      'The visitor is reading an article titled: "' + ctx.title + '". ' +
      'Article labels: ' + (ctx.labels.length ? ctx.labels.join(', ') : 'ophthalmology') + '. ' +
      'IMPORTANT: Answer questions ONLY about the topic of this specific article. ' +
      'If the article is about glaucoma - answer about glaucoma specifically. ' +
      'If about retinal diseases - answer about retinal diseases specifically. ' +
      'If about a specific research paper or study - discuss that study and related science. ' +
      'Be accurate, cite mechanisms, and use proper medical/scientific terminology when appropriate. ' +
      'Keep answers to 4-5 sentences. Be informative but accessible. ' +
      'Do not use markdown headers or bullet points. ' +
      'Always end with: For clinical decisions, always consult peer-reviewed literature and a qualified ophthalmologist. ' +
      'Be AdSense-safe always.';

    return fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
        origin: window.location.hostname
      })
    }).then(function(r){ return r.json(); })
    .then(function(data){
      if(data && data.content && data.content[0]){ return data.content[0].text; }
      return 'I could not process that right now. Please try again!';
    });
  }

  function sendMessage(text){
    if(!text || !text.trim()){ return; }
    var btn = document.getElementById('obSendBtn');
    var input = document.getElementById('obInput');
    var ctx = getPageContext();

    addMsg('user', text);
    input.value = '';
    input.style.height = 'auto';
    btn.disabled = true;
    showTyping();

    callAI(text, ctx).then(function(aiText){
      removeTyping();
      var formatted = aiText.replace(/\n\n/g,'<br><br>').replace(/\n/g,'<br>');
      getAmazonKeywords(aiText, text, ctx, function(keywords){
        addMsg('ai', formatted + buildProductCards(keywords));
        btn.disabled = false;
        input.focus();
      });
    }).catch(function(){
      removeTyping();
      addMsg('ai','&#128533; Sorry, something went wrong. Please try again!');
      btn.disabled = false;
      input.focus();
    });
  }

  /* ============================================================
     STEP 7 - Init
  ============================================================ */
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', buildWidget);
  } else {
    buildWidget();
  }

})();
