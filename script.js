/**
 * Mini Portfolio Application - JavaScript Module
 * Desarrollado con GitHub Copilot para demostrar competencias en desarrollo web
 * 
 * Funcionalidades incluidas:
 * - Navegación responsiva con menú hamburguesa
 * - Carga dinámica de proyectos desde JSON
 * - Validación completa de formulario de contacto
 * - Funciones auxiliares para formateo de datos
 * - Animaciones y efectos de UI
 */

// ===== VARIABLES GLOBALES Y CONFIGURACIÓN =====
const CONFIG = {
    projectsUrl: './projects.json',
    animationDuration: 300,
    scrollOffset: 70,
    debounceDelay: 250
};

let projectsData = null;

// ===== UTILIDADES Y FUNCIONES AUXILIARES =====

/**
 * Función debounce para optimizar eventos que se ejecutan frecuentemente
 * @param {Function} func - Función a ejecutar
 * @param {number} wait - Tiempo de espera en ms
 * @param {boolean} immediate - Si ejecutar inmediatamente
 * @returns {Function} Función debounced
 */
function debounce(func, wait, immediate) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            timeout = null;
            if (!immediate) func(...args);
        };
        const callNow = immediate && !timeout;
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
        if (callNow) func(...args);
    };
}

/**
 * Valida formato de email usando expresión regular
 * @param {string} email - Email a validar
 * @returns {boolean} True si el email es válido
 */
function validateEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
}

/**
 * Formatea número de teléfono al formato internacional
 * Acepta diferentes formatos y los normaliza
 * @param {string} phone - Número de teléfono sin formatear
 * @returns {string} Teléfono formateado o string vacío si es inválido
 */
function formatPhoneNumber(phone) {
    // Remover todos los caracteres no numéricos
    const cleaned = phone.replace(/\D/g, '');
    
    // Validar longitud (entre 7 y 15 dígitos según estándar internacional)
    if (cleaned.length < 7 || cleaned.length > 15) {
        return '';
    }
    
    // Formatear según longitud
    if (cleaned.length === 10) {
        // Formato nacional: (123) 456-7890
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
        // Formato internacional US: +1 (123) 456-7890
        return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
    } else {
        // Formato internacional genérico
        return `+${cleaned}`;
    }
}

/**
 * Valida número de teléfono
 * @param {string} phone - Número de teléfono a validar
 * @returns {boolean} True si el teléfono es válido
 */
function validatePhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{6,14}$/;
    const cleaned = phone.replace(/\D/g, '');
    return phoneRegex.test(cleaned) && cleaned.length >= 7 && cleaned.length <= 15;
}

/**
 * Sanitiza string para prevenir XSS
 * @param {string} str - String a sanitizar
 * @returns {string} String sanitizado
 */
function sanitizeString(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

/**
 * Formatea fecha en formato legible en español
 * @param {string} dateString - Fecha en formato ISO
 * @returns {string} Fecha formateada
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        timeZone: 'UTC'
    };
    return date.toLocaleDateString('es-ES', options);
}

/**
 * Muestra notificación temporal al usuario
 * @param {string} message - Mensaje a mostrar
 * @param {string} type - Tipo de notificación (success, error, info)
 * @param {number} duration - Duración en ms (default: 3000)
 */
function showNotification(message, type = 'info', duration = 3000) {
    // Crear elemento de notificación
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${getNotificationIcon(type)}"></i>
            <span>${sanitizeString(message)}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    // Añadir estilos dinámicamente si no existen
    if (!document.getElementById('notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                min-width: 300px;
                max-width: 500px;
                padding: 1rem;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                transform: translateX(400px);
                transition: all 0.3s ease;
            }
            .notification.show {
                transform: translateX(0);
            }
            .notification-success {
                background: #d4edda;
                color: #155724;
                border-left: 4px solid #28a745;
            }
            .notification-error {
                background: #f8d7da;
                color: #721c24;
                border-left: 4px solid #dc3545;
            }
            .notification-info {
                background: #d1ecf1;
                color: #0c5460;
                border-left: 4px solid #17a2b8;
            }
            .notification-content {
                display: flex;
                align-items: center;
                gap: 0.5rem;
            }
            .notification-close {
                margin-left: auto;
                background: none;
                border: none;
                font-size: 1.5rem;
                cursor: pointer;
                opacity: 0.7;
            }
            .notification-close:hover {
                opacity: 1;
            }
        `;
        document.head.appendChild(styles);
    }
    
    // Añadir al DOM
    document.body.appendChild(notification);
    
    // Mostrar con animación
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Auto-remove después del duration
    const autoRemove = setTimeout(() => {
        removeNotification(notification);
    }, duration);
    
    // Event listener para cerrar manualmente
    notification.querySelector('.notification-close').addEventListener('click', () => {
        clearTimeout(autoRemove);
        removeNotification(notification);
    });
}

/**
 * Obtiene el icono apropiado para el tipo de notificación
 * @param {string} type - Tipo de notificación
 * @returns {string} Clase de icono de FontAwesome
 */
function getNotificationIcon(type) {
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };
    return icons[type] || icons.info;
}

/**
 * Remueve notificación del DOM con animación
 * @param {HTMLElement} notification - Elemento de notificación
 */
function removeNotification(notification) {
    notification.classList.remove('show');
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 300);
}

// ===== NAVEGACIÓN RESPONSIVA =====

/**
 * Inicializa la navegación responsiva
 * Configura el menú hamburguesa y la navegación suave
 */
function initNavigation() {
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');
    
    if (!navToggle || !navMenu) return;
    
    // Toggle del menú móvil
    navToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        
        // Animar hamburger menu
        const bars = navToggle.querySelectorAll('.bar');
        bars.forEach((bar, index) => {
            bar.style.transform = navMenu.classList.contains('active') 
                ? `rotate(${index === 0 ? '45deg' : index === 1 ? '0deg' : '-45deg'}) ${index === 1 ? 'scaleX(0)' : ''}`
                : 'none';
        });
    });
    
    // Cerrar menú al hacer clic en un enlace
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Obtener el target del enlace
            const targetId = link.getAttribute('href').substring(1);
            const targetSection = document.getElementById(targetId);
            
            if (targetSection) {
                // Smooth scroll al section
                const offsetTop = targetSection.offsetTop - CONFIG.scrollOffset;
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }
            
            // Cerrar menú móvil
            navMenu.classList.remove('active');
            
            // Resetear hamburger menu
            const bars = navToggle.querySelectorAll('.bar');
            bars.forEach(bar => {
                bar.style.transform = 'none';
            });
        });
    });
    
    // Efecto de scroll en navbar
    const navbar = document.getElementById('navbar');
    const handleScroll = debounce(() => {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
            navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.1)';
        } else {
            navbar.style.background = 'rgba(255, 255, 255, 0.95)';
            navbar.style.boxShadow = 'none';
        }
    }, 10);
    
    window.addEventListener('scroll', handleScroll);
}

// ===== CARGA DINÁMICA DE PROYECTOS =====

/**
 * Carga los proyectos desde el archivo JSON
 * Implementa manejo de errores y loading states
 */
async function loadProjects() {
    const projectsGrid = document.getElementById('projects-grid');
    
    if (!projectsGrid) {
        console.error('No se encontró el contenedor de proyectos');
        return;
    }
    
    try {
        // Mostrar loading
        projectsGrid.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Cargando proyectos...</p>
            </div>
        `;
        
        // Cargar datos del JSON
        const response = await fetch(CONFIG.projectsUrl);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        projectsData = data;
        
        // Validar estructura de datos
        if (!data.projects || !Array.isArray(data.projects)) {
            throw new Error('Estructura de datos inválida');
        }
        
        // Renderizar proyectos
        renderProjects(data.projects);
        
        // Mostrar notificación de éxito
        showNotification(
            `Se cargaron ${data.projects.length} proyectos exitosamente`, 
            'success', 
            2000
        );
        
    } catch (error) {
        console.error('Error cargando proyectos:', error);
        
        // Mostrar mensaje de error
        projectsGrid.innerHTML = `
            <div class="loading">
                <i class="fas fa-exclamation-triangle" style="color: #e53e3e;"></i>
                <p style="color: #e53e3e;">Error cargando proyectos: ${error.message}</p>
                <button class="btn btn-primary" onclick="loadProjects()" style="margin-top: 1rem;">
                    <i class="fas fa-redo"></i> Reintentar
                </button>
            </div>
        `;
        
        showNotification('Error cargando proyectos. Por favor intenta de nuevo.', 'error');
    }
}

/**
 * Renderiza los proyectos en el DOM
 * @param {Array} projects - Array de proyectos a renderizar
 */
function renderProjects(projects) {
    const projectsGrid = document.getElementById('projects-grid');
    
    if (!projects || projects.length === 0) {
        projectsGrid.innerHTML = `
            <div class="loading">
                <i class="fas fa-info-circle"></i>
                <p>No hay proyectos disponibles</p>
            </div>
        `;
        return;
    }
    
    // Ordenar proyectos: destacados primero, luego por fecha
    const sortedProjects = projects.sort((a, b) => {
        if (a.featured !== b.featured) {
            return b.featured - a.featured; // Featured primero
        }
        return new Date(b.date) - new Date(a.date); // Más recientes primero
    });
    
    // Generar HTML para cada proyecto
    const projectsHTML = sortedProjects.map(project => createProjectCard(project)).join('');
    
    // Insertar en el DOM
    projectsGrid.innerHTML = projectsHTML;
    
    // Añadir animaciones de entrada
    const projectCards = projectsGrid.querySelectorAll('.project-card');
    projectCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

/**
 * Crea el HTML para una tarjeta de proyecto
 * @param {Object} project - Datos del proyecto
 * @returns {string} HTML de la tarjeta de proyecto
 */
function createProjectCard(project) {
    const {
        id,
        title,
        description,
        image,
        technologies = [],
        github,
        demo,
        featured = false,
        category = '',
        date
    } = project;
    
    // Generar etiquetas de tecnologías
    const techTags = technologies.map(tech => 
        `<span class="tech-tag">${sanitizeString(tech)}</span>`
    ).join('');
    
    // Solo generar enlace de demo (sin GitHub)
    const linksHTML = demo ? `
        <div class="project-links">
            <a href="${demo}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">
                <i class="fas fa-external-link-alt"></i>
                Demo
            </a>
        </div>
    ` : '';
    
    return `
        <div class="project-card" data-project-id="${id}">
            <div class="project-image" style="background-image: url('${image}')">
                ${featured ? '<span class="project-featured">Destacado</span>' : ''}
            </div>
            <div class="project-content">
                <div class="project-category">${sanitizeString(category)}</div>
                <h3 class="project-title">${sanitizeString(title)}</h3>
                <p class="project-description">${sanitizeString(description)}</p>
                ${techTags ? `<div class="project-technologies">${techTags}</div>` : ''}
                ${linksHTML}
            </div>
        </div>
    `;
}

// ===== VALIDACIÓN DE FORMULARIO DE CONTACTO =====

/**
 * Inicializa la validación del formulario de contacto
 * Implementa validación en tiempo real y al envío
 */
function initContactForm() {
    const form = document.getElementById('contact-form');
    
    if (!form) {
        console.warn('Formulario de contacto no encontrado');
        return;
    }
    
    const fields = {
        name: document.getElementById('name'),
        email: document.getElementById('email'),
        phone: document.getElementById('phone'),
        subject: document.getElementById('subject'),
        message: document.getElementById('message')
    };
    
    const errors = {
        name: document.getElementById('name-error'),
        email: document.getElementById('email-error'),
        phone: document.getElementById('phone-error'),
        subject: document.getElementById('subject-error'),
        message: document.getElementById('message-error')
    };
    
    // Validación en tiempo real
    Object.keys(fields).forEach(fieldName => {
        const field = fields[fieldName];
        const errorElement = errors[fieldName];
        
        if (!field || !errorElement) return;
        
        // Validar mientras el usuario escribe (con debounce)
        const validateField = debounce(() => {
            const validation = validateFormField(fieldName, field.value);
            showFieldError(errorElement, validation.message);
            
            // Actualizar estilos del campo
            if (validation.isValid) {
                field.style.borderColor = '#48bb78';
                field.style.boxShadow = '0 0 0 3px rgba(72, 187, 120, 0.1)';
            } else if (field.value.length > 0) {
                field.style.borderColor = '#e53e3e';
                field.style.boxShadow = '0 0 0 3px rgba(229, 62, 62, 0.1)';
            } else {
                field.style.borderColor = '#e2e8f0';
                field.style.boxShadow = 'none';
            }
        }, CONFIG.debounceDelay);
        
        field.addEventListener('input', validateField);
        field.addEventListener('blur', validateField);
        
        // Formatear teléfono automáticamente
        if (fieldName === 'phone') {
            field.addEventListener('input', (e) => {
                const formatted = formatPhoneNumber(e.target.value);
                if (formatted && formatted !== e.target.value) {
                    e.target.value = formatted;
                }
            });
        }
    });
    
    // Validación al enviar el formulario
    form.addEventListener('submit', handleFormSubmit);
}

/**
 * Valida un campo específico del formulario
 * @param {string} fieldName - Nombre del campo
 * @param {string} value - Valor del campo
 * @returns {Object} Resultado de la validación
 */
function validateFormField(fieldName, value) {
    const trimmedValue = value.trim();
    
    switch (fieldName) {
        case 'name':
            if (!trimmedValue) {
                return { isValid: false, message: 'El nombre es obligatorio' };
            }
            if (trimmedValue.length < 2) {
                return { isValid: false, message: 'El nombre debe tener al menos 2 caracteres' };
            }
            if (trimmedValue.length > 100) {
                return { isValid: false, message: 'El nombre es demasiado largo (máximo 100 caracteres)' };
            }
            // Validar que solo contenga letras, espacios y algunos caracteres especiales
            if (!/^[a-zA-ZÀ-ÿ\u00f1\u00d1\s\-'\.]+$/.test(trimmedValue)) {
                return { isValid: false, message: 'El nombre contiene caracteres no válidos' };
            }
            return { isValid: true, message: '' };
            
        case 'email':
            if (!trimmedValue) {
                return { isValid: false, message: 'El correo electrónico es obligatorio' };
            }
            if (!validateEmail(trimmedValue)) {
                return { isValid: false, message: 'Por favor ingresa un correo electrónico válido' };
            }
            return { isValid: true, message: '' };
            
        case 'phone':
            // El teléfono es opcional, pero si se proporciona debe ser válido
            if (trimmedValue && !validatePhone(trimmedValue)) {
                return { isValid: false, message: 'Por favor ingresa un número de teléfono válido' };
            }
            return { isValid: true, message: '' };
            
        case 'subject':
            if (!trimmedValue) {
                return { isValid: false, message: 'El asunto es obligatorio' };
            }
            if (trimmedValue.length < 5) {
                return { isValid: false, message: 'El asunto debe tener al menos 5 caracteres' };
            }
            if (trimmedValue.length > 200) {
                return { isValid: false, message: 'El asunto es demasiado largo (máximo 200 caracteres)' };
            }
            return { isValid: true, message: '' };
            
        case 'message':
            if (!trimmedValue) {
                return { isValid: false, message: 'El mensaje es obligatorio' };
            }
            if (trimmedValue.length < 10) {
                return { isValid: false, message: 'El mensaje debe tener al menos 10 caracteres' };
            }
            if (trimmedValue.length > 2000) {
                return { isValid: false, message: 'El mensaje es demasiado largo (máximo 2000 caracteres)' };
            }
            return { isValid: true, message: '' };
            
        default:
            return { isValid: true, message: '' };
    }
}

/**
 * Muestra mensaje de error en un campo
 * @param {HTMLElement} errorElement - Elemento donde mostrar el error
 * @param {string} message - Mensaje de error
 */
function showFieldError(errorElement, message) {
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.opacity = message ? '1' : '0';
    }
}

/**
 * Maneja el envío del formulario
 * @param {Event} e - Evento de envío
 */
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitButton = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    
    // Validar todos los campos
    let isFormValid = true;
    const validationResults = {};
    
    ['name', 'email', 'phone', 'subject', 'message'].forEach(fieldName => {
        const value = formData.get(fieldName) || '';
        const validation = validateFormField(fieldName, value);
        validationResults[fieldName] = validation;
        
        if (!validation.isValid) {
            isFormValid = false;
            const errorElement = document.getElementById(`${fieldName}-error`);
            showFieldError(errorElement, validation.message);
        }
    });
    
    if (!isFormValid) {
        showNotification('Por favor corrige los errores en el formulario', 'error');
        return;
    }
    
    // Deshabilitar botón y mostrar loading
    const originalButtonText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
    
    try {
        // Simular envío del formulario (en una aplicación real aquí iría la llamada a la API)
        await simulateFormSubmission(formData);
        
        // Mostrar éxito
        showNotification('¡Mensaje enviado exitosamente! Te contactaré pronto.', 'success', 5000);
        
        // Limpiar formulario
        form.reset();
        
        // Resetear estilos de los campos
        const fields = form.querySelectorAll('input, textarea');
        fields.forEach(field => {
            field.style.borderColor = '#e2e8f0';
            field.style.boxShadow = 'none';
        });
        
        // Limpiar mensajes de error
        const errorElements = form.querySelectorAll('.error-message');
        errorElements.forEach(error => {
            error.textContent = '';
            error.style.opacity = '0';
        });
        
    } catch (error) {
        console.error('Error enviando formulario:', error);
        showNotification('Error enviando el mensaje. Por favor intenta de nuevo.', 'error');
    } finally {
        // Restaurar botón
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonText;
    }
}

/**
 * Simula el envío del formulario
 * En una aplicación real, aquí se haría la llamada a la API del servidor
 * @param {FormData} formData - Datos del formulario
 */
async function simulateFormSubmission(formData) {
    return new Promise((resolve, reject) => {
        // Simular delay de red
        setTimeout(() => {
            // Simular éxito en el 90% de los casos
            if (Math.random() > 0.1) {
                console.log('Datos del formulario:', Object.fromEntries(formData));
                resolve();
            } else {
                reject(new Error('Error simulado de red'));
            }
        }, 1500);
    });
}

// ===== EFECTOS Y ANIMACIONES =====

/**
 * Inicializa efectos de scroll y animaciones
 */
function initScrollEffects() {
    // Intersection Observer para animaciones de entrada
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    // Observar elementos que deben animarse
    const animatedElements = document.querySelectorAll('.about-content, .project-card, .contact-form, .contact-info');
    animatedElements.forEach(el => observer.observe(el));
    
    // Efecto parallax sutil en el hero
    const hero = document.querySelector('.hero');
    if (hero) {
        const handleParallax = debounce(() => {
            const scrolled = window.pageYOffset;
            const rate = scrolled * -0.5;
            hero.style.transform = `translateY(${rate}px)`;
        }, 10);
        
        window.addEventListener('scroll', handleParallax);
    }
}

/**
 * Inicializa efectos de tipeo para el hero
 */
function initTypingEffect() {
    const heroSubtitle = document.querySelector('.hero-subtitle');
    if (!heroSubtitle) return;
    
    const originalText = heroSubtitle.textContent;
    const typingSpeed = 50;
    const deletingSpeed = 30;
    const pauseDuration = 2000;
    
    let charIndex = 0;
    let isDeleting = false;
    
    function typeEffect() {
        const currentText = originalText.substring(0, charIndex);
        heroSubtitle.textContent = currentText;
        
        if (!isDeleting && charIndex < originalText.length) {
            charIndex++;
            setTimeout(typeEffect, typingSpeed);
        } else if (isDeleting && charIndex > 0) {
            charIndex--;
            setTimeout(typeEffect, deletingSpeed);
        } else if (!isDeleting && charIndex === originalText.length) {
            setTimeout(() => {
                isDeleting = true;
                typeEffect();
            }, pauseDuration);
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            setTimeout(typeEffect, 500);
        }
    }
    
    // Iniciar efecto después de un delay
    setTimeout(typeEffect, 1000);
}

// ===== INICIALIZACIÓN DE LA APLICACIÓN =====

/**
 * Función principal que inicializa toda la aplicación
 * Se ejecuta cuando el DOM está completamente cargado
 */
function initApp() {
    console.log('🚀 Inicializando Mini Portfolio App - Desarrollado con GitHub Copilot');
    
    try {
        // Inicializar módulos principales
        initNavigation();
        initContactForm();
        initScrollEffects();
        initTypingEffect();
        
        // Cargar proyectos
        loadProjects();
        
        console.log('✅ Aplicación inicializada correctamente');
        
        // Mostrar mensaje de bienvenida
        setTimeout(() => {
            showNotification('¡Bienvenido a mi portafolio! 🎉', 'success', 3000);
        }, 1000);
        
    } catch (error) {
        console.error('❌ Error inicializando la aplicación:', error);
        showNotification('Error iniciando la aplicación', 'error');
    }
}

// ===== EVENT LISTENERS =====

// Inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Manejo de errores globales
window.addEventListener('error', (e) => {
    console.error('Error global:', e.error);
    showNotification('Se produjo un error inesperado', 'error');
});

// Manejo de errores de promesas no capturadas
window.addEventListener('unhandledrejection', (e) => {
    console.error('Promise rechazada:', e.reason);
    e.preventDefault();
});

// Exponer funciones útiles al scope global para debugging
window.portfolioApp = {
    loadProjects,
    validateEmail,
    formatPhoneNumber,
    showNotification,
    projectsData: () => projectsData
};

console.log('📝 Portfolio JavaScript cargado - Desarrollado con GitHub Copilot');
