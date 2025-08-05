// Supabase Configuration
const SUPABASE_URL = 'https://zdpppjmejkvqlclyjtwp.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkcHBwam1lamt2cWxjbHlqdHdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzMTA4MTMsImV4cCI6MjA2OTg4NjgxM30.50qoqj_rs6odFMKk1jbc2nMTHXrTmCNFWhK9ks6JnUI';

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Global Variables
let currentUser = null;
let vehicles = [];
let nextId = 1;

// DOM Elements
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const showSignupLink = document.getElementById('show-signup');
const showLoginLink = document.getElementById('show-login');
const logoutBtn = document.getElementById('logout-btn');
const userEmailSpan = document.getElementById('user-email');
const vehicleForm = document.getElementById('vehicleForm');
const vehicleTableBody = document.getElementById('vehicleTableBody');
const editModal = new bootstrap.Modal(document.getElementById('editModal'));
const vehicleDetailsModal = new bootstrap.Modal(document.getElementById('vehicleDetailsModal'));
const editForm = document.getElementById('editForm');
const saveEditBtn = document.getElementById('saveEdit');
const refreshBtn = document.getElementById('refreshBtn');
const editFromDetailsBtn = document.getElementById('editFromDetails');

// Content Sections
const dashboardSectionEl = document.getElementById('dashboardSection');
const addVehicleSectionEl = document.getElementById('addVehicleSection');
const vehicleInventorySectionEl = document.getElementById('vehicleInventorySection');

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadSampleData();
});

// Initialize Application
function initializeApp() {
    // Check if user is already logged in
    const session = supabase.auth.getSession();
    session.then(({ data: { session } }) => {
        if (session) {
            currentUser = session.user;
            showDashboard();
            loadVehicles();
        } else {
            showAuth();
        }
    });
}

// Setup Event Listeners
function setupEventListeners() {
    // Authentication
    loginForm.addEventListener('submit', handleLogin);
    signupForm.addEventListener('submit', handleSignup);
    showSignupLink.addEventListener('click', toggleAuthForms);
    showLoginLink.addEventListener('click', toggleAuthForms);
    logoutBtn.addEventListener('click', handleLogout);

    // Vehicle Management
    vehicleForm.addEventListener('submit', handleVehicleSubmit);
    saveEditBtn.addEventListener('click', handleEditSave);
    refreshBtn.addEventListener('click', loadVehicles);
    editFromDetailsBtn.addEventListener('click', editFromDetails);
}

// Sidebar Navigation Functions
function showDashboard() {
    // Update active nav link
    updateActiveNavLink('dashboard');
    
    // Show dashboard section
    dashboardSectionEl.style.display = 'block';
    addVehicleSectionEl.style.display = 'none';
    vehicleInventorySectionEl.style.display = 'none';
    
    // Add animation
    dashboardSectionEl.classList.add('animate__animated', 'animate__fadeIn');
    setTimeout(() => {
        dashboardSectionEl.classList.remove('animate__animated', 'animate__fadeIn');
    }, 800);
    
    // Update recent activity
    updateRecentActivity();
}

function showAddVehicle() {
    // Update active nav link
    updateActiveNavLink('add-vehicle');
    
    // Show add vehicle section
    addVehicleSectionEl.style.display = 'block';
    dashboardSectionEl.style.display = 'none';
    vehicleInventorySectionEl.style.display = 'none';
    
    // Add animation
    addVehicleSectionEl.classList.add('animate__animated', 'animate__slideInUp');
    setTimeout(() => {
        addVehicleSectionEl.classList.remove('animate__animated', 'animate__slideInUp');
    }, 800);
}

function showVehicleInventory() {
    // Update active nav link
    updateActiveNavLink('inventory');
    
    // Show inventory section
    vehicleInventorySectionEl.style.display = 'block';
    dashboardSectionEl.style.display = 'none';
    addVehicleSectionEl.style.display = 'none';
    
    // Add animation
    vehicleInventorySectionEl.classList.add('animate__animated', 'animate__slideInUp');
    setTimeout(() => {
        vehicleInventorySectionEl.classList.remove('animate__animated', 'animate__slideInUp');
    }, 800);
}

function updateActiveNavLink(section) {
    // Remove active class from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Add active class to current section
    const navLinks = document.querySelectorAll('.nav-link');
    switch(section) {
        case 'dashboard':
            navLinks[0].classList.add('active');
            break;
        case 'add-vehicle':
            navLinks[1].classList.add('active');
            break;
        case 'inventory':
            navLinks[2].classList.add('active');
            break;
    }
}

function updateRecentActivity() {
    const recentActivityEl = document.getElementById('recentActivity');
    
    if (vehicles.length === 0) {
        recentActivityEl.innerHTML = '<p class="text-muted">No recent activity to display</p>';
        return;
    }
    
    // Get last 5 vehicles
    const recentVehicles = vehicles.slice(-5).reverse();
    
    let activityHTML = '';
    recentVehicles.forEach(vehicle => {
        const date = new Date(vehicle.created_at).toLocaleDateString();
        activityHTML += `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class="fas fa-car"></i>
                </div>
                <div class="activity-content">
                    <h6>${vehicle.make} ${vehicle.model} (${vehicle.year})</h6>
                    <p>Added on ${date}</p>
                </div>
            </div>
        `;
    });
    
    recentActivityEl.innerHTML = activityHTML;
}

// Form Functions
function resetForm() {
    vehicleForm.reset();
    showSuccessMessage('Form has been reset successfully!');
}

// Export Functions
function exportToCSV() {
    if (vehicles.length === 0) {
        showErrorMessage('No vehicles to export');
        return;
    }
    
    // Create CSV content
    const headers = ['ID', 'Make', 'Model', 'Year', 'Mileage', 'Created Date'];
    const csvContent = [
        headers.join(','),
        ...vehicles.map(vehicle => [
            vehicle.id,
            vehicle.make,
            vehicle.model,
            vehicle.year,
            vehicle.mileage || '',
            new Date(vehicle.created_at).toLocaleDateString()
        ].join(','))
    ].join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vehicle_inventory_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    showSuccessMessage('CSV file exported successfully!');
}

// Authentication Functions
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        showLoading(loginForm.querySelector('button'));
        
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });
        
        if (error) throw error;
        
        currentUser = data.user;
        showSuccessMessage('Login successful!');
        showDashboard();
        loadVehicles();
        
    } catch (error) {
        showErrorMessage(error.message);
    } finally {
        hideLoading(loginForm.querySelector('button'));
    }
}

async function handleSignup(e) {
    e.preventDefault();
    
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (password !== confirmPassword) {
        showErrorMessage('Passwords do not match');
        return;
    }
    
    try {
        showLoading(signupForm.querySelector('button'));
        
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password
        });
        
        if (error) throw error;
        
        showSuccessMessage('Account created successfully! Please check your email for verification.');
        
    } catch (error) {
        showErrorMessage(error.message);
    } finally {
        hideLoading(signupForm.querySelector('button'));
    }
}

async function handleLogout() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        
        currentUser = null;
        vehicles = [];
        showAuth();
        showSuccessMessage('Logged out successfully!');
        
    } catch (error) {
        showErrorMessage(error.message);
    }
}

// UI Functions
function toggleAuthForms() {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    
    if (loginForm.style.display === 'none') {
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
    } else {
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
    }
}

function showAuth() {
    authSection.style.display = 'flex';
    dashboardSection.style.display = 'none';
}

function showDashboard() {
    authSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    userEmailSpan.textContent = currentUser.email;
    
    // Show dashboard section by default
    showDashboard();
}

function showLoading(button) {
    button.disabled = true;
    button.innerHTML = '<span class="loading"></span> Loading...';
}

function hideLoading(button) {
    button.disabled = false;
    button.innerHTML = button.getAttribute('data-original-text') || 'Submit';
}

// Vehicle Management Functions
async function handleVehicleSubmit(e) {
    e.preventDefault();
    
    const make = document.getElementById('make').value;
    const model = document.getElementById('model').value;
    const year = parseInt(document.getElementById('year').value);
    const mileage = document.getElementById('mileage').value ? parseInt(document.getElementById('mileage').value) : null;
    
    // Validation
    if (!validateVehicleData(make, model, year, mileage)) {
        return;
    }
    
    const vehicle = {
        id: nextId++,
        make: make,
        model: model,
        year: year,
        mileage: mileage,
        user_id: currentUser.id,
        created_at: new Date().toISOString()
    };
    
    try {
        // Try to save to Supabase first
        if (currentUser) {
            const { data, error } = await supabase
                .from('vehicles')
                .insert([vehicle]);
            
            if (error) throw error;
        }
        
        // Add to local array and localStorage
        vehicles.push(vehicle);
        saveVehiclesToLocalStorage();
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
        
        // Reset form and show success message
        vehicleForm.reset();
        showSuccessMessage('Vehicle added successfully!');
        
        // Switch to inventory section to show the new vehicle
        setTimeout(() => {
            showVehicleInventory();
        }, 1500);
        
    } catch (error) {
        // Fallback to localStorage only
        vehicles.push(vehicle);
        saveVehiclesToLocalStorage();
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
        vehicleForm.reset();
        showSuccessMessage('Vehicle added successfully! (Saved locally)');
        
        // Switch to inventory section to show the new vehicle
        setTimeout(() => {
            showVehicleInventory();
        }, 1500);
    }
}

function validateVehicleData(make, model, year, mileage) {
    // Required fields validation
    if (!make || !model || !year) {
        showErrorMessage('Make, Model, and Year are required fields');
        return false;
    }
    
    // Year validation
    if (year < 1900) {
        showErrorMessage('Year must be greater than 1900');
        return false;
    }
    
    // Mileage validation (if provided)
    if (mileage !== null) {
        if (mileage < 5000 || mileage > 10000) {
            showErrorMessage('Current Mileage must be between 5000 and 10000');
            return false;
        }
    }
    
    return true;
}

async function loadVehicles() {
    try {
        if (currentUser) {
            // Try to load from Supabase
            const { data, error } = await supabase
                .from('vehicles')
                .select('*')
                .eq('user_id', currentUser.id)
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            
            vehicles = data || [];
        } else {
            // Load from localStorage
            vehicles = loadVehiclesFromLocalStorage();
        }
        
        // Update nextId
        if (vehicles.length > 0) {
            nextId = Math.max(...vehicles.map(v => v.id)) + 1;
        }
        
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
        
    } catch (error) {
        // Fallback to localStorage
        vehicles = loadVehiclesFromLocalStorage();
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
    }
}

function renderVehicleTable() {
    vehicleTableBody.innerHTML = '';
    
    if (vehicles.length === 0) {
        vehicleTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-car fa-2x mb-2"></i>
                    <br>No vehicles found. Add your first vehicle above.
                </td>
            </tr>
        `;
        return;
    }
    
    vehicles.forEach(vehicle => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${vehicle.id}</td>
            <td>${vehicle.make}</td>
            <td>${vehicle.model}</td>
            <td>${vehicle.year}</td>
            <td>${vehicle.mileage || '-'}</td>
            <td>
                <button class="btn btn-action btn-view" onclick="viewVehicleDetails(${vehicle.id})" title="View Details">
                    <i class="fas fa-eye"></i> View
                </button>
                <button class="btn btn-action btn-edit" onclick="editVehicle(${vehicle.id})" title="Edit Vehicle">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn btn-action btn-delete" onclick="deleteVehicle(${vehicle.id})" title="Delete Vehicle">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `;
        vehicleTableBody.appendChild(row);
    });
}

function viewVehicleDetails(id) {
    const vehicle = vehicles.find(v => v.id === id);
    if (!vehicle) return;
    
    // Populate details modal
    document.getElementById('detailId').textContent = vehicle.id;
    document.getElementById('detailMake').textContent = vehicle.make;
    document.getElementById('detailModel').textContent = vehicle.model;
    document.getElementById('detailYear').textContent = vehicle.year;
    document.getElementById('detailMileage').textContent = vehicle.mileage || 'Not specified';
    document.getElementById('detailCreated').textContent = new Date(vehicle.created_at).toLocaleDateString();
    
    // Calculate statistics
    const currentYear = new Date().getFullYear();
    const ageYears = currentYear - vehicle.year;
    const avgMileagePerYear = vehicle.mileage ? Math.round(vehicle.mileage / ageYears) : 0;
    const condition = getVehicleCondition(vehicle.year, vehicle.mileage);
    
    document.getElementById('ageYears').textContent = ageYears;
    document.getElementById('avgMileage').textContent = avgMileagePerYear;
    document.getElementById('condition').textContent = condition;
    
    // Store vehicle ID for edit from details
    editFromDetailsBtn.setAttribute('data-vehicle-id', vehicle.id);
    
    vehicleDetailsModal.show();
}

function getVehicleCondition(year, mileage) {
    const currentYear = new Date().getFullYear();
    const age = currentYear - year;
    
    if (age <= 2) return 'Excellent';
    if (age <= 5) return 'Good';
    if (age <= 10) return 'Fair';
    return 'Old';
}

function editFromDetails() {
    const vehicleId = parseInt(editFromDetailsBtn.getAttribute('data-vehicle-id'));
    vehicleDetailsModal.hide();
    editVehicle(vehicleId);
}

function editVehicle(id) {
    const vehicle = vehicles.find(v => v.id === id);
    if (!vehicle) return;
    
    document.getElementById('editId').value = vehicle.id;
    document.getElementById('editMake').value = vehicle.make;
    document.getElementById('editModel').value = vehicle.model;
    document.getElementById('editYear').value = vehicle.year;
    document.getElementById('editMileage').value = vehicle.mileage || '';
    
    editModal.show();
}

async function handleEditSave() {
    const id = parseInt(document.getElementById('editId').value);
    const make = document.getElementById('editMake').value;
    const model = document.getElementById('editModel').value;
    const year = parseInt(document.getElementById('editYear').value);
    const mileage = document.getElementById('editMileage').value ? parseInt(document.getElementById('editMileage').value) : null;
    
    // Validation
    if (!validateVehicleData(make, model, year, mileage)) {
        return;
    }
    
    const updatedVehicle = {
        make: make,
        model: model,
        year: year,
        mileage: mileage
    };
    
    try {
        // Try to update in Supabase
        if (currentUser) {
            const { error } = await supabase
                .from('vehicles')
                .update(updatedVehicle)
                .eq('id', id)
                .eq('user_id', currentUser.id);
            
            if (error) throw error;
        }
        
        // Update local array
        const index = vehicles.findIndex(v => v.id === id);
        if (index !== -1) {
            vehicles[index] = { ...vehicles[index], ...updatedVehicle };
            saveVehiclesToLocalStorage();
            renderVehicleTable();
            updateStatistics();
            updateRecentActivity();
        }
        
        editModal.hide();
        showSuccessMessage('Vehicle updated successfully!');
        
    } catch (error) {
        // Fallback to localStorage only
        const index = vehicles.findIndex(v => v.id === id);
        if (index !== -1) {
            vehicles[index] = { ...vehicles[index], ...updatedVehicle };
            saveVehiclesToLocalStorage();
            renderVehicleTable();
            updateStatistics();
            updateRecentActivity();
        }
        
        editModal.hide();
        showSuccessMessage('Vehicle updated successfully! (Saved locally)');
    }
}

async function deleteVehicle(id) {
    if (!confirm('Are you sure you want to delete this vehicle?')) {
        return;
    }
    
    try {
        // Try to delete from Supabase
        if (currentUser) {
            const { error } = await supabase
                .from('vehicles')
                .delete()
                .eq('id', id)
                .eq('user_id', currentUser.id);
            
            if (error) throw error;
        }
        
        // Remove from local array
        vehicles = vehicles.filter(v => v.id !== id);
        saveVehiclesToLocalStorage();
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
        
        showSuccessMessage('Vehicle deleted successfully!');
        
    } catch (error) {
        // Fallback to localStorage only
        vehicles = vehicles.filter(v => v.id !== id);
        saveVehiclesToLocalStorage();
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
        showSuccessMessage('Vehicle deleted successfully! (Saved locally)');
    }
}

// Statistics Functions
function updateStatistics() {
    const totalVehicles = vehicles.length;
    const totalMileage = vehicles.reduce((sum, v) => sum + (v.mileage || 0), 0);
    const avgYear = vehicles.length > 0 ? Math.round(vehicles.reduce((sum, v) => sum + v.year, 0) / vehicles.length) : 0;
    const activeVehicles = vehicles.filter(v => v.year >= new Date().getFullYear() - 10).length;
    
    document.getElementById('totalVehicles').textContent = totalVehicles;
    document.getElementById('totalMileage').textContent = totalMileage.toLocaleString();
    document.getElementById('avgYear').textContent = avgYear;
    document.getElementById('activeVehicles').textContent = activeVehicles;
}

// Local Storage Functions
function saveVehiclesToLocalStorage() {
    localStorage.setItem('vehicles', JSON.stringify(vehicles));
}

function loadVehiclesFromLocalStorage() {
    const stored = localStorage.getItem('vehicles');
    return stored ? JSON.parse(stored) : [];
}

// Sample Data
function loadSampleData() {
    const storedVehicles = loadVehiclesFromLocalStorage();
    if (storedVehicles.length === 0) {
        // Only load sample data if no user is logged in (for demo purposes)
        if (!currentUser) {
            const sampleVehicles = [
                { id: 1, make: 'Toyota', model: 'Civic', year: 2023, mileage: 7500, user_id: 'sample', created_at: new Date().toISOString() },
                { id: 2, make: 'Honda', model: 'City', year: 2020, mileage: 8500, user_id: 'sample', created_at: new Date().toISOString() },
                { id: 3, make: 'Lexus', model: 'ES 300H', year: 2025, mileage: 6000, user_id: 'sample', created_at: new Date().toISOString() }
            ];
            
            vehicles = sampleVehicles;
            nextId = 4;
            saveVehiclesToLocalStorage();
            renderVehicleTable();
            updateStatistics();
            updateRecentActivity();
        }
    } else {
        vehicles = storedVehicles;
        if (vehicles.length > 0) {
            nextId = Math.max(...vehicles.map(v => v.id)) + 1;
        }
        renderVehicleTable();
        updateStatistics();
        updateRecentActivity();
    }
}

// Message Functions
function showSuccessMessage(message) {
    showMessage(message, 'success');
}

function showErrorMessage(message) {
    showMessage(message, 'danger');
}

function showMessage(message, type) {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    // Create new alert
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Insert at the top of the main content
    const mainContent = document.querySelector('.main-content');
    mainContent.insertBefore(alert, mainContent.firstChild);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        if (alert.parentNode) {
            alert.remove();
        }
    }, 5000);
}

// Make functions globally available
window.editVehicle = editVehicle;
window.deleteVehicle = deleteVehicle;
window.viewVehicleDetails = viewVehicleDetails;
window.showDashboard = showDashboard;
window.showAddVehicle = showAddVehicle;
window.showVehicleInventory = showVehicleInventory;
window.resetForm = resetForm;
window.exportToCSV = exportToCSV; 