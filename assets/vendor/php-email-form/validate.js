/**
* PHP Email Form Validation - v3.11
* URL: https://bootstrapmade.com/php-email-form/
* Author: BootstrapMade.com
*/
(function () {
  "use strict";

  let forms = document.querySelectorAll('.php-email-form');

  forms.forEach( function(e) {
    e.addEventListener('submit', function(event) {
      event.preventDefault();

      let thisForm = this;

      let action = thisForm.getAttribute('action');
      if (thisForm.dataset.submitting) return;
      const widget = thisForm.querySelector('.cf-turnstile');
      if (widget && !new FormData(thisForm).get('cf-turnstile-response')) {
        displayError(thisForm, 'Complete the security check above, then try again.');
        return;
      }
      let recaptcha = thisForm.getAttribute('data-recaptcha-site-key');
      
      if( ! action ) {
        displayError(thisForm, 'The form action property is not set!');
        return;
      }
      thisForm.querySelector('.loading').classList.add('d-block');
      thisForm.querySelector('.error-message').classList.remove('d-block');
      thisForm.querySelector('.sent-message').classList.remove('d-block');

      let formData = new FormData( thisForm );

      if ( recaptcha ) {
        if(typeof grecaptcha !== "undefined" ) {
          grecaptcha.ready(function() {
            try {
              grecaptcha.execute(recaptcha, {action: 'php_email_form_submit'})
              .then(token => {
                formData.set('recaptcha-response', token);
                php_email_form_submit(thisForm, action, formData);
              })
            } catch(error) {
              displayError(thisForm, error);
            }
          });
        } else {
          displayError(thisForm, 'The reCaptcha javascript API url is not loaded!')
        }
      } else {
        php_email_form_submit(thisForm, action, formData);
      }
    });
  });

  function php_email_form_submit(thisForm, action, formData) {
    thisForm.dataset.submitting = 'true';
    fetch(action, {
      method: 'POST',
      body: formData,
      headers: {'X-Requested-With': 'XMLHttpRequest'}
    })
    .then(async response => {
      const message = await response.text();
      if (response.ok) return message;
      const isPlainText = response.headers.get('Content-Type')?.startsWith('text/plain');
      throw new Error(isPlainText && message.length < 300 && message
        || 'We could not send your request. Please try again.');
    })
    .then(data => {
      thisForm.querySelector('.loading').classList.remove('d-block');
      if (data.trim() == 'OK') {
        thisForm.querySelector('.sent-message').classList.add('d-block');
        thisForm.reset(); 
        // Custom event, not part of the original PHP Email Form library —
        // lets other scripts (e.g. assets/js/ads-conversions.js) react to a
        // real successful submission without touching this vendor file's
        // actual logic. Fires only on the real "OK" success path, same
        // condition validate.js itself uses.
        thisForm.dispatchEvent(new CustomEvent('rica:form-success', { bubbles: true, detail: { action } }));
      } else {
        throw new Error(data ? data : 'Form submission failed and no error message returned from: ' + action); 
      }
    })
    .catch((error) => {
      displayError(thisForm, error.message || 'We could not send your request. Please try again.');
    })
    .finally(() => {
      delete thisForm.dataset.submitting;
      const widget = thisForm.querySelector('.cf-turnstile');
      if (widget?.querySelector('iframe, [name="cf-turnstile-response"]')) {
        window.turnstile?.reset(widget);
      }
    });
  }

  function displayError(thisForm, error) {
    thisForm.querySelector('.loading').classList.remove('d-block');
    thisForm.querySelector('.error-message').textContent = String(error);
    thisForm.querySelector('.error-message').classList.add('d-block');
    thisForm.dispatchEvent(new CustomEvent('rica:form-error'));
  }

})();
