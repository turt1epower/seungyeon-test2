const apiKey =
  import.meta.env.VITE_GPT_API_KEY ||
  import.meta.env.VITE_OPENAI_API_KEY ||
  ''

function renderUI(app) {
  app.innerHTML = `
    <div class="chatbot">
      <div class="chat-header">
        <div class="bot-avatar" aria-hidden="true">🤖</div>
        <div class="titles">
          <h1 class="title">논설문 주제 도우미</h1>
          <p class="subtitle">초등학생을 위한 주제·근거 추천 챗봇</p>
        </div>
      </div>

      <div class="chat-card">
        <div id="messages" class="messages" aria-live="polite"></div>

        <form id="chat-form" class="chat-form">
          <label for="user-input" class="sr-only">질문 입력</label>
          <div class="input-row">
            <textarea id="user-input" class="input" rows="2" placeholder="예: 환경 보호와 관련된 논설문 주제를 추천해줘"></textarea>
            <button id="send-btn" class="send-btn" type="submit" title="보내기">➤</button>
          </div>
          <div class="status-row">
            <span id="status" class="status" role="status" aria-live="polite"></span>
          </div>
        </form>
      </div>

      <div class="hint">
        예시 질문
        <ul>
          <li>저학년에게 맞는 학교 생활 주제 추천</li>
          <li>동물 보호 관련 논설문 주제 3개와 근거</li>
          <li>플라스틱 사용 줄이기 찬반 주제와 양쪽 근거</li>
        </ul>
      </div>
    </div>
  `
}

function appendMessage(messagesEl, role, text) {
  const wrapper = document.createElement('div')
  wrapper.className = role === 'user' ? 'msg msg-user' : 'msg msg-assistant'
  wrapper.innerText = text
  messagesEl.appendChild(wrapper)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function guardApiKey(messagesEl) {
  if (!apiKey) {
    appendMessage(
      messagesEl,
      'assistant',
      '환경변수가 설정되지 않았어요. .env 파일에 VITE_GPT_API_KEY(또는 VITE_OPENAI_API_KEY)를 설정한 뒤 다시 시도해 주세요.'
    )
    return false
  }
  return true
}

async function askOpenAI(userText) {
  const systemPrompt =
    '너는 초등학생을 위한 논설문 주제 추천 도우미야. ' +
    '항상 쉬운 단어와 짧은 문장으로 설명하고, 3개의 주제와 각각 2가지 이상의 간단한 근거를 불릿으로 제시해. ' +
    '가능하면 찬성과 반대 관점 모두를 생각해 보도록 질문을 던져. ' +
    '출력 형식: 1) 주제 제목 2) 근거 목록 3) 생각거리 한 문장.'

  const payload = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userText }
    ],
    temperature: 0.7
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(payload)
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`OpenAI 오류: ${res.status} ${res.statusText} ${text}`)
  }

  const data = await res.json()
  const content =
    data?.choices?.[0]?.message?.content?.trim?.() ||
    '응답을 이해하지 못했어요. 다시 시도해 주세요.'
  return content
}

export function initChatbot() {
  const app = document.querySelector('#app')
  if (!app) return
  renderUI(app)

  const messagesEl = document.getElementById('messages')
  const formEl = document.getElementById('chat-form')
  const inputEl = document.getElementById('user-input')
  const statusEl = document.getElementById('status')

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault()
    const userText = inputEl.value.trim()
    if (!userText) return
    if (!guardApiKey(messagesEl)) return

    appendMessage(messagesEl, 'user', userText)
    inputEl.value = ''
    statusEl.textContent = '생각 중...'
    try {
      const answer = await askOpenAI(userText)
      appendMessage(messagesEl, 'assistant', answer)
    } catch (err) {
      appendMessage(messagesEl, 'assistant', String(err.message || err))
    } finally {
      statusEl.textContent = ''
    }
  })
}


