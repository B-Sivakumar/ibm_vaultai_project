const token = localStorage.getItem('vault_token');
if (!token) window.location.href = 'index.html';

document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('vault_token');
    window.location.href = 'index.html';
});

// --- Modal Logic (Add Credential) ---
const addModal = document.getElementById('add-modal');
const addForm = document.getElementById('add-credential-form');
const addMsg = document.getElementById('modal-msg');

document.getElementById('open-modal-btn').addEventListener('click', () => addModal.classList.remove('hidden'));
document.getElementById('close-modal-btn').addEventListener('click', () => {
    addModal.classList.add('hidden');
    addForm.reset();
    addMsg.className = 'message hidden';
});

// --- Vault Loading & Rendering ---
let allCredentials = []; 
const vaultGrid = document.getElementById('vault-grid');
const searchInput = document.getElementById('search-input');
const vaultCount = document.getElementById('vault-count');

async function loadVault() {
    try {
        const response = await fetch('http://127.0.0.1:5001/api/credentials', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Failed to fetch');
        
        allCredentials = await response.json();
        vaultCount.innerText = allCredentials.length;
        renderGrid(allCredentials);
    } catch (error) {
        vaultGrid.innerHTML = '<p class="subtitle">Failed to load vault data.</p>';
    }
}

function renderGrid(credentials) {
    vaultGrid.innerHTML = ''; 
    if (credentials.length === 0) {
        vaultGrid.innerHTML = '<p class="subtitle" style="grid-column: 1/-1; text-align:center;">Your vault is empty.</p>';
        return;
    }

    credentials.forEach(cred => {
        const card = document.createElement('div');
        card.className = 'glass-card vault-card';
        card.innerHTML = `
            <div class="card-header">
                <h3>${cred.website}</h3>
                <span class="category-badge">${cred.category}</span>
            </div>
            <p class="card-user"><i class="ph ph-user"></i> ${cred.username}</p>
            <div class="password-box">
                <input type="password" value="${cred.password}" readonly class="secret-input" id="pwd-${cred._id}">
                <div class="card-actions">
                    <button onclick="requestVerification('reveal', '${cred._id}')" class="icon-btn" id="btn-reveal-${cred._id}" title="Unlock Password">
                        <i class="ph ph-eye"></i>
                    </button>
                    <button onclick="requestVerification('copy', '${cred._id}')" class="icon-btn copy-btn" title="Copy Password">
                        <i class="ph ph-copy"></i>
                    </button>
                </div>
            </div>
        `;
        vaultGrid.appendChild(card);
    });
}

searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allCredentials.filter(c => 
        c.website.toLowerCase().includes(term) || c.username.toLowerCase().includes(term)
    );
    renderGrid(filtered);
});

// --- Security Verification Logic ---
const verifyModal = document.getElementById('verify-modal');
const verifyForm = document.getElementById('verify-form');
const verifyMsg = document.getElementById('verify-msg');

let pendingAction = null; // 'reveal' or 'copy'
let pendingCredId = null;

// Opens the modal when user clicks Eye or Copy
window.requestVerification = function(action, id) {
    pendingAction = action;
    pendingCredId = id;
    verifyModal.classList.remove('hidden');
    document.getElementById('verify-password').focus();
};

document.getElementById('close-verify-btn').addEventListener('click', () => {
    verifyModal.classList.add('hidden');
    verifyForm.reset();
    verifyMsg.className = 'message hidden';
});

// Handles the Master Password Submission
verifyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const masterPassword = document.getElementById('verify-password').value;
    const btn = document.getElementById('verify-btn');
    
    btn.textContent = 'Verifying...';
    btn.disabled = true;

    try {
        // Send master password to backend for verification & decryption
        const response = await fetch(`http://127.0.0.1:5001/api/credentials/reveal/${pendingCredId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ masterPassword })
        });
        
        const data = await response.json();

        if (response.ok) {
            // Verification Passed!
            verifyModal.classList.add('hidden');
            verifyForm.reset();
            verifyMsg.className = 'message hidden';

            // Execute the requested action using the decrypted text from the server
            if (pendingAction === 'copy') {
                copyToClipboard(data.decryptedPassword);
            } else if (pendingAction === 'reveal') {
                showTemporaryPassword(pendingCredId, data.decryptedPassword);
            }
        } else {
            verifyMsg.textContent = data.message;
            verifyMsg.className = 'message error';
            verifyMsg.classList.remove('hidden');
        }
    } catch (error) {
        verifyMsg.textContent = 'Server connection failed.';
        verifyMsg.className = 'message error';
        verifyMsg.classList.remove('hidden');
    } finally {
        btn.textContent = 'Verify & Unlock';
        btn.disabled = false;
    }
});

// UI Helper: Copy
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        const toast = document.getElementById('toast');
        toast.classList.remove('hidden');
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 2000);
    });
}

// UI Helper: Reveal & Auto-Hide
function showTemporaryPassword(id, plainText) {
    const input = document.getElementById(`pwd-${id}`);
    const btn = document.getElementById(`btn-reveal-${id}`);
    const icon = btn.querySelector('i');

    const originalEncryptedHash = input.value; // Store the hash

    // Show the decrypted password
    input.type = "text";
    input.value = plainText; 
    icon.className = 'ph ph-eye-slash';
    icon.style.color = "var(--primary-glow)";

    // SECURITY FEATURE: Auto-hide after 8 seconds
    setTimeout(() => {
        input.type = "password";
        input.value = originalEncryptedHash; // Put the hash back
        icon.className = 'ph ph-eye';
        icon.style.color = "var(--text-muted)";
    }, 8000);
}

// --- Add Credential Logic ---
addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const website = document.getElementById('cred-website').value;
    const username = document.getElementById('cred-username').value;
    const password = document.getElementById('cred-password').value;
    const btn = document.getElementById('save-cred-btn');

    btn.textContent = 'Encrypting...'; btn.disabled = true;

    try {
        const response = await fetch('http://127.0.0.1:5001/api/credentials/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ website, username, password })
        });
        const data = await response.json();
        
        if (response.ok) {
            addMsg.textContent = data.message;
            addMsg.className = 'message success';
            addMsg.classList.remove('hidden');
            addForm.reset();
            loadVault(); 
            setTimeout(() => { addModal.classList.add('hidden'); addMsg.className = 'message hidden'; }, 1000);
        } else {
            addMsg.textContent = data.message; addMsg.className = 'message error'; addMsg.classList.remove('hidden');
        }
    } catch (error) {
        addMsg.textContent = 'Server failed.'; addMsg.className = 'message error'; addMsg.classList.remove('hidden');
    } finally {
        btn.textContent = 'Secure & Save'; btn.disabled = false;
    }
});

loadVault();