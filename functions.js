function init() {
    const buttonGrid = document.getElementById('buttonGrid');
    Object.keys(promptData).forEach(key => {
        const button = document.createElement('button');
        button.className = 'q-button';
        button.textContent = key;
        button.onclick = () => loadPrompt(key);
        buttonGrid.appendChild(button);
    });
}

function parsePromptTemplate(template) {
    const parts = [];
    let currentText = '';
    let i = 0;
    
    while (i < template.length) {
        if (template[i] === '{') {
            if (currentText) {
                parts.push({ type: 'text', content: currentText });
                currentText = '';
            }
            
            const endIndex = template.indexOf('}', i);
            const inputDef = template.substring(i + 1, endIndex);
            const typeMatch = inputDef.match(/type:(text|textarea|image)/);
            const placeholderMatch = inputDef.match(/placeholder:([^,}]+)/);
            
            parts.push({
                type: 'input',
                inputType: typeMatch ? typeMatch[1] : 'text',
                placeholder: placeholderMatch ? placeholderMatch[1].trim() : ''
            });
            
            i = endIndex + 1;
        } else {
            currentText += template[i];
            i++;
        }
    }
    
    if (currentText) parts.push({ type: 'text', content: currentText });
    
    return parts;
}

function loadPrompt(qKey) {
    const promptArea = document.getElementById('promptArea');
    promptArea.innerHTML = '';
    
    const qData = promptData[qKey];
    const firstKey = qKey + '-1';
    
    if (qData[firstKey]) renderPromptStep(qData, firstKey, promptArea);
}

function renderPromptStep(qData, stepKey, container) {
    const stepContainer = document.createElement('div');
    stepContainer.className = 'prompt-area';
    
    const template = qData[stepKey];
    const parts = parsePromptTemplate(template);
    const inputValues = [];
    
    parts.forEach((part, index) => {
        if (part.type === 'text') {
            const textSpan = document.createElement('span');
            textSpan.className = 'prompt-text';
            textSpan.textContent = part.content;
            stepContainer.appendChild(textSpan);
        } else if (part.type === 'input') {
            let inputElement;
            
            if (part.inputType === 'textarea') {
                inputElement = document.createElement('textarea');
            } else if (part.inputType === 'image') {
                const imageNote = document.createElement('div');
                imageNote.className = 'prompt-text';
                imageNote.textContent = '[画像を添付してください (jpg/png)]';
                imageNote.style.color = '#666';
                imageNote.style.fontStyle = 'italic';
                stepContainer.appendChild(imageNote);
                return;
            } else {
                inputElement = document.createElement('input');
                inputElement.type = 'text';
            }
            
            inputElement.className = 'input-field';
            inputElement.placeholder = part.placeholder;
            inputValues.push(inputElement);
            stepContainer.appendChild(inputElement);
        }
    });
    
    const generateButton = document.createElement('button');
    generateButton.className = 'action-button';
    generateButton.textContent = 'これでリクエスト文を生成する';
    generateButton.disabled = true;
    
    // 入力チェック関数
    const checkInputs = () => {
        const allFilled = inputValues.every(input => input.value.trim() !== '');
        generateButton.disabled = !allFilled;
    };
    
    // 各入力欄にイベントリスナーを追加
    inputValues.forEach(input => {
        input.addEventListener('input', checkInputs);
    });
    
    generateButton.onclick = () => {
        generateButton.classList.add('hidden');
        
        // 入力欄付きリクエスト文を非表示にする
        const allElements = stepContainer.children;
        for (let i = 0; i < allElements.length; i++) {
            const element = allElements[i];
            if (element.classList.contains('prompt-text') || 
                element.classList.contains('input-field') ||
                element.tagName === 'SPAN') {
                element.classList.add('hidden');
            }
        }
        
        const generatedPrompt = document.createElement('div');
        generatedPrompt.className = 'generated-prompt';
        generatedPrompt.contentEditable = 'true';
        
        let promptText = '';
        let inputIndex = 0;
        
        parts.forEach(part => {
            if (part.type === 'text') {
                promptText += part.content;
            } else if (part.type === 'input' && part.inputType !== 'image') {
                promptText += inputValues[inputIndex].value || `[${part.placeholder}]`;
                inputIndex++;
            }
        });
        
        generatedPrompt.textContent = promptText;
        stepContainer.appendChild(generatedPrompt);
        
        const copyButton = document.createElement('button');
        copyButton.className = 'action-button copy';
        copyButton.textContent = 'プロンプトをコピー';
        copyButton.onclick = () => copyToClipboard(generatedPrompt.textContent);
        stepContainer.appendChild(copyButton);
        
        const nextStepKey = stepKey.replace(/-(\d+)$/, (match, num) => '-' + (parseInt(num) + 1));
        if (qData[nextStepKey]) {
            const moreButton = document.createElement('button');
            moreButton.className = 'action-button secondary';
            moreButton.textContent = 'さらにリクエストする';
            moreButton.onclick = () => {
                moreButton.classList.add('hidden');
                const nextContainer = document.createElement('div');
                nextContainer.className = 'step-container';
                stepContainer.appendChild(nextContainer);
                renderPromptStep(qData, nextStepKey, nextContainer);
            };
            stepContainer.appendChild(moreButton);
        }
    };
    
    stepContainer.appendChild(generateButton);
    container.appendChild(stepContainer);
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        const notification = document.getElementById('copyNotification');
        notification.classList.add('show');
        setTimeout(() => {
            notification.classList.remove('show');
        }, 2000);
    });
}
