/**
 * Use this file for JavaScript code that you want to run in the front-end
 * on posts/pages that contain this block.
 *
 * When this file is defined as the value of the `viewScript` property
 * in `block.json` it will be enqueued on the front end of the site.
 *
 * Example:
 *
 * ```js
 * {
 *   "viewScript": "file:./view.js"
 * }
 * ```
 *
 * If you're not making any changes to this file because your project doesn't need any
 * JavaScript running in the front-end, then you should delete this file and remove
 * the `viewScript` property from `block.json`.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/#view-script
 */

document.addEventListener('DOMContentLoaded', function () {

    const loadMoreButtons = document.querySelectorAll('.zapgb-load-more-btn');

    loadMoreButtons.forEach(button => {

        button.addEventListener('click', function (e) {
            e.preventDefault();

            if (!window.zapgbAjax) {
                console.error('zapgbAjax not found');
                return;
            }

            const _this     = this;
            const container = _this.closest('.zapgb-dynamic-grid').querySelector('.zapgb-row');
            const wrapper   = _this.closest('.zapgb-load-more-wrap');

            const atts  = JSON.parse(_this.dataset.atts);
            let paged   = parseInt(_this.dataset.paged) || 1;
            const originalText = _this.innerHTML;

            // Loading state
            _this.disabled = true;
            _this.innerHTML = 'Loading...';
            _this.style.opacity = '0.7';

            const formData = new FormData();
            formData.append('action', 'zapgb_load_more');
            formData.append('atts', JSON.stringify(atts));
            formData.append('paged', paged);
            formData.append('nonce', window.zapgbAjax.nonce);

            fetch(window.zapgbAjax.ajaxUrl, {
                method: 'POST',
                body: formData
            })
            .then(res => res.text())
            .then(html => {

                if (html.trim() !== '') {
                    container.insertAdjacentHTML('beforeend', html);

                    paged++;
                    _this.dataset.paged = paged;

                    _this.disabled = false;
                    _this.innerHTML = originalText;
                    _this.style.opacity = '1';
                } else {
                    _this.remove();

                    const msg = document.createElement('p');
                    msg.className = 'no-more-posts';
                    msg.innerText = 'No more posts found.';
                    wrapper.appendChild(msg);
                }
            })
            .catch(err => {
                console.error('AJAX Error:', err);
                _this.disabled = false;
                _this.innerHTML = originalText;
                _this.style.opacity = '1';
            });
        });
    });
});
