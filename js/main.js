// Smooth scrolling to top
function scrollToTop(event) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Toggle service field visibility based on subject selection
function toggleServiceField(value) {
    const serviceField = document.getElementById('service-field');
    if (value === 'All Services') {
        serviceField.style.display = 'block';
    } else {
        serviceField.style.display = 'none';
    }
}

// Smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('a.nav-link').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href').substring(1);
            if (document.getElementById(targetId)) {
                e.preventDefault();
                document.getElementById(targetId).scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});

const contactForm = document.getElementById('contact-form');
const contactError = document.getElementById('contact-error');
const submitButton = document.getElementById('hold-submit');
const holdHint = document.getElementById('hold-hint');
const HOLD_MS = 1500;
const MIN_FILL_MS = 3000;
const pageLoadedAt = Date.now();
const phonePattern = /^[+()\d][\d\s().+-]{6,19}$/;
let holdTimer = null;
let holdCompleted = false;

document.getElementById('hold-label').textContent = 'Hold to send';
holdHint.hidden = false;

function cancelHold() {
    clearTimeout(holdTimer);
    holdTimer = null;
    submitButton.classList.remove('holding');
}

function startHold() {
    if (holdTimer !== null || submitButton.disabled) return;
    submitButton.classList.add('holding');
    holdTimer = setTimeout(() => {
        cancelHold();
        holdCompleted = true;
        try {
            contactForm.requestSubmit();
        } finally {
            holdCompleted = false;
        }
    }, HOLD_MS);
}

submitButton.addEventListener('pointerdown', (event) => {
    if (event.button === 0) startHold();
});
['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => submitButton.addEventListener(type, cancelHold));
submitButton.addEventListener('click', (event) => event.preventDefault());
submitButton.addEventListener('contextmenu', (event) => event.preventDefault());
submitButton.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat) startHold();
    }
});
submitButton.addEventListener('keyup', (event) => {
    if (event.key === ' ' || event.key === 'Enter') cancelHold();
});

contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    contactError.hidden = true;

    if (!holdCompleted) {
        contactError.textContent = 'Please press and hold the send button to submit your message.';
        contactError.hidden = false;
        return;
    }

    const looksAutomated =
        contactForm.elements.namedItem('_gotcha').value !== '' ||
        Date.now() - pageLoadedAt < MIN_FILL_MS ||
        !phonePattern.test(contactForm.elements.namedItem('phone').value.trim());
    if (looksAutomated) {
        contactError.textContent = 'Please check your phone number and try again in a moment.';
        contactError.hidden = false;
        return;
    }

    submitButton.disabled = true;
    let response;
    try {
        response = await fetch(contactForm.action, {
            method: 'POST',
            body: new FormData(contactForm),
            headers: { Accept: 'application/json' }
        });
    } catch (error) {
        contactError.textContent = 'We could not confirm whether your message was sent. Please check before trying again.';
        contactError.hidden = false;
        submitButton.disabled = false;
        return;
    }

    if (!response.ok) {
        contactError.textContent = 'Your message could not be sent. Please try again later.';
        contactError.hidden = false;
        submitButton.disabled = false;
        return;
    }

    window.location.assign('thank-you.html');
});
