// API Base URL
const API_BASE = window.location.origin;

// Toast notification function
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// API call wrapper
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        showToast(error.message, 'error');
        throw error;
    }
}

// Tab navigation
function setupTabs() {
    const navItems = document.querySelectorAll('.nav-item');
    const tabContents = document.querySelectorAll('.tab-content');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tabName = item.dataset.tab;
            
            // Update nav items
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            // Update tab contents
            tabContents.forEach(content => content.classList.remove('active'));
            document.getElementById(tabName).classList.add('active');
            
            // Load tab data
            loadTabData(tabName);
        });
    });
}

// Load tab-specific data
function loadTabData(tabName) {
    switch (tabName) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'network':
            loadNetwork();
            break;
        case 'blockchain':
            // No auto-load for blockchain tab
            break;
        case 'chaincode':
            // No auto-load for chaincode tab
            break;
        case 'backup':
            loadBackups();
            break;
    }
}

// Dashboard functions
async function loadDashboard() {
    await Promise.all([
        loadNetworkStatus(),
        loadHealthStatus(),
        loadPeersCount(),
        loadOrderersCount()
    ]);
}

async function loadNetworkStatus() {
    const statusElement = document.getElementById('networkStatus');
    try {
        const data = await apiCall('/api/network/status');
        statusElement.innerHTML = '<span class="badge badge-success">Running</span>';
    } catch (error) {
        statusElement.innerHTML = '<span class="badge badge-danger">Error</span>';
    }
}

async function loadHealthStatus() {
    const healthElement = document.getElementById('healthStatus');
    try {
        const data = await apiCall('/api/network/health');
        healthElement.innerHTML = '<span class="badge badge-success">Healthy</span>';
    } catch (error) {
        healthElement.innerHTML = '<span class="badge badge-danger">Unhealthy</span>';
    }
}

async function loadPeersCount() {
    const peersElement = document.getElementById('activePeers');
    try {
        const data = await apiCall('/api/peers');
        const activePeers = data.peers.filter(p => p.status === 'running').length;
        peersElement.textContent = `${activePeers}/${data.peers.length}`;
    } catch (error) {
        peersElement.textContent = 'Error';
    }
}

async function loadOrderersCount() {
    const orderersElement = document.getElementById('activeOrderers');
    try {
        const data = await apiCall('/api/orderers');
        const activeOrderers = data.orderers.filter(o => o.status === 'running').length;
        orderersElement.textContent = `${activeOrderers}/${data.orderers.length}`;
    } catch (error) {
        orderersElement.textContent = 'Error';
    }
}

// Network functions
async function loadNetwork() {
    await Promise.all([
        loadPeers(),
        loadOrderers(),
        loadChannels()
    ]);
}

async function loadPeers() {
    const listElement = document.getElementById('peersList');
    try {
        const data = await apiCall('/api/peers');
        
        listElement.innerHTML = data.peers.map(peer => `
            <div class="component-item">
                <span class="component-name">${peer.name}</span>
                <div class="component-status">
                    <span class="status-dot ${peer.status}"></span>
                    <span>${peer.status}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        listElement.innerHTML = '<p class="loading">Error loading peers</p>';
    }
}

async function loadOrderers() {
    const listElement = document.getElementById('orderersList');
    try {
        const data = await apiCall('/api/orderers');
        
        listElement.innerHTML = data.orderers.map(orderer => `
            <div class="component-item">
                <span class="component-name">${orderer.name}</span>
                <div class="component-status">
                    <span class="status-dot ${orderer.status}"></span>
                    <span>${orderer.status}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        listElement.innerHTML = '<p class="loading">Error loading orderers</p>';
    }
}

async function loadChannels() {
    const listElement = document.getElementById('channelsList');
    try {
        const data = await apiCall('/api/channels');
        
        listElement.innerHTML = data.channels.map(channel => `
            <div class="channel-item">
                <div class="channel-name">${channel.name}</div>
                <div class="channel-orgs">
                    ${channel.organizations.map(org => 
                        `<span class="org-badge">${org}</span>`
                    ).join('')}
                </div>
            </div>
        `).join('');
    } catch (error) {
        listElement.innerHTML = '<p class="loading">Error loading channels</p>';
    }
}

// Blockchain functions
async function getChannelInfo() {
    const channel = document.getElementById('channelSelect').value;
    const resultElement = document.getElementById('channelInfo');
    
    resultElement.innerHTML = '<p class="loading">Loading...</p>';
    
    try {
        const data = await apiCall(`/api/blockchain/info/${channel}`);
        resultElement.innerHTML = `<pre>${JSON.stringify(data.info, null, 2)}</pre>`;
        showToast('Channel info retrieved successfully', 'success');
    } catch (error) {
        resultElement.innerHTML = '<p class="loading">Error loading channel info</p>';
    }
}

async function getBlock() {
    const channel = document.getElementById('channelSelect').value;
    const blockNumber = document.getElementById('blockNumber').value;
    const resultElement = document.getElementById('blockInfo');
    
    if (!blockNumber) {
        showToast('Please enter a block number', 'error');
        return;
    }
    
    resultElement.innerHTML = '<p class="loading">Loading...</p>';
    
    try {
        const data = await apiCall(`/api/blockchain/block/${channel}/${blockNumber}`);
        resultElement.innerHTML = `<pre>${JSON.stringify(data.block, null, 2)}</pre>`;
        showToast('Block retrieved successfully', 'success');
    } catch (error) {
        resultElement.innerHTML = '<p class="loading">Error loading block</p>';
    }
}

// Chaincode functions
async function queryChaincode() {
    const channel = document.getElementById('queryChannel').value;
    const chaincode = document.getElementById('queryChaincode').value;
    const funcName = document.getElementById('queryFunction').value;
    const argsInput = document.getElementById('queryArgs').value;
    const resultElement = document.getElementById('queryResult');
    
    if (!funcName) {
        showToast('Please enter a function name', 'error');
        return;
    }
    
    let args = [];
    if (argsInput) {
        try {
            args = JSON.parse(argsInput);
        } catch (error) {
            showToast('Invalid JSON for arguments', 'error');
            return;
        }
    }
    
    resultElement.innerHTML = '<p class="loading">Querying...</p>';
    
    try {
        const data = await apiCall('/api/chaincode/query', {
            method: 'POST',
            body: JSON.stringify({
                channel,
                chaincode,
                function: funcName,
                args
            })
        });
        
        resultElement.innerHTML = `<pre>${JSON.stringify(data.result, null, 2)}</pre>`;
        showToast('Query executed successfully', 'success');
    } catch (error) {
        resultElement.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}

async function invokeChaincode() {
    const channel = document.getElementById('invokeChannel').value;
    const chaincode = document.getElementById('invokeChaincode').value;
    const funcName = document.getElementById('invokeFunction').value;
    const argsInput = document.getElementById('invokeArgs').value;
    const resultElement = document.getElementById('invokeResult');
    
    if (!funcName) {
        showToast('Please enter a function name', 'error');
        return;
    }
    
    let args = [];
    if (argsInput) {
        try {
            args = JSON.parse(argsInput);
        } catch (error) {
            showToast('Invalid JSON for arguments', 'error');
            return;
        }
    }
    
    resultElement.innerHTML = '<p class="loading">Invoking...</p>';
    
    try {
        const data = await apiCall('/api/chaincode/invoke', {
            method: 'POST',
            body: JSON.stringify({
                channel,
                chaincode,
                function: funcName,
                args
            })
        });
        
        resultElement.innerHTML = `<pre>${JSON.stringify(data.result, null, 2)}</pre>`;
        showToast('Transaction submitted successfully', 'success');
    } catch (error) {
        resultElement.innerHTML = `<p class="loading">Error: ${error.message}</p>`;
    }
}

// Backup functions
async function createBackup() {
    const button = event.target.closest('button');
    button.disabled = true;
    button.textContent = 'Creating backup...';
    
    try {
        const data = await apiCall('/api/backup/create', {
            method: 'POST'
        });
        
        showToast('Backup created successfully', 'success');
        
        // Reload backups list if in backup tab
        const backupTab = document.getElementById('backup');
        if (backupTab.classList.contains('active')) {
            await loadBackups();
        }
    } catch (error) {
        // Error already shown by apiCall
    } finally {
        button.disabled = false;
        button.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Create ${button.id === 'createBackupBtn' ? 'Backup' : 'New Backup'}
        `;
    }
}

async function loadBackups() {
    const listElement = document.getElementById('backupsList');
    listElement.innerHTML = '<p class="loading">Loading backups...</p>';
    
    try {
        const data = await apiCall('/api/backup/list');
        listElement.innerHTML = `<pre>${data.backups}</pre>`;
    } catch (error) {
        listElement.innerHTML = '<p class="loading">Error loading backups</p>';
    }
}

// Network management
async function restartNetwork() {
    if (!confirm('Are you sure you want to restart the entire network? This will cause temporary downtime.')) {
        return;
    }
    
    const button = event.target.closest('button');
    button.disabled = true;
    button.textContent = 'Restarting...';
    
    try {
        const data = await apiCall('/api/network/restart', {
            method: 'POST'
        });
        
        showToast('Network restarted successfully', 'success');
        
        // Reload dashboard
        setTimeout(() => {
            loadDashboard();
        }, 2000);
    } catch (error) {
        // Error already shown by apiCall
    } finally {
        button.disabled = false;
        button.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M23 4v6h-6M1 20v-6h6"/>
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
            </svg>
            Restart Network
        `;
    }
}

// Refresh all data
function refreshAll() {
    const activeTab = document.querySelector('.tab-content.active');
    const tabName = activeTab.id;
    
    showToast('Refreshing data...', 'info');
    loadTabData(tabName);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupTabs();
    loadDashboard();
    
    // Event listeners
    document.getElementById('refreshBtn').addEventListener('click', refreshAll);
    document.getElementById('restartNetworkBtn').addEventListener('click', restartNetwork);
    document.getElementById('createBackupBtn').addEventListener('click', createBackup);
    document.getElementById('createBackupBtnTab').addEventListener('click', createBackup);
    document.getElementById('listBackupsBtn').addEventListener('click', loadBackups);
    document.getElementById('getChannelInfoBtn').addEventListener('click', getChannelInfo);
    document.getElementById('getBlockBtn').addEventListener('click', getBlock);
    document.getElementById('queryChaincodeBtn').addEventListener('click', queryChaincode);
    document.getElementById('invokeChaincodeBtn').addEventListener('click', invokeChaincode);
});
