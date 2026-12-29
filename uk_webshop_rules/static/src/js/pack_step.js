/** @odoo-module **/

import { ConfirmationDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { _t } from "@web/core/l10n/translation";
import { rpc } from "@web/core/network/rpc";
import publicWidget from "@web/legacy/js/public/public_widget";
import wSaleUtils from "@website_sale/js/website_sale_utils";
import "@website_sale/js/website_sale";

const WebsiteSale = publicWidget.registry.WebsiteSale;

if (WebsiteSale) {
    WebsiteSale.include({
        events: Object.assign({}, WebsiteSale.prototype.events, {
            'change #products_grid input[name="add_qty"]': '_onChangeShopListQty',
            'click a[name="website_sale_main_button"]': '_onClickCheckoutMainButton',
        }),

        // Bind the OWL dialog service so confirmation/warning popups can be opened.
        init() {
            this._super(...arguments);
            this.dialog = this.bindService("dialog");
        },

        // Handle + / - button clicks by stepping in multiples of data-step (pack size).
        onClickAddCartJSON(ev) {
            const $link = $(ev.currentTarget);
            const $input = $link.closest('.input-group').find('input');
            const step = parseFloat($input.data('step') || 1);
            if (step <= 1) {
                return this._super(...arguments);
            }
            ev.preventDefault();
            const min = parseFloat($input.data('min') || 0);
            const max = parseFloat($input.data('max') || Infinity);
            const previousQty = parseFloat($input.val() || 0);
            const delta = $link.has('.fa-minus').length ? -step : step;
            const newQty = Math.max(min, Math.min(max, previousQty + delta));
            if (newQty !== previousQty) {
                $input.val(newQty).trigger('change');
            }
            return false;
        },

        // Validate order total (> 0) and warn if pallet room is outside 25.5-26.0 on Confirm Order click.
        _onClickCheckoutMainButton(ev) {
            const $btn = $(ev.currentTarget);
            const href = $btn.attr('href');
            const totalEl = document.getElementById('order_total_pallet_room');
            if (!href || $btn.hasClass('disabled') || !totalEl) {
                return;
            }
            const amountTotal = parseFloat(totalEl.dataset.amountTotal);
            if (!Number.isNaN(amountTotal) && amountTotal <= 0) {
                ev.preventDefault();
                ev.stopPropagation();
                this.dialog.add(ConfirmationDialog, {
                    title: _t("Invalid Order Total"),
                    body: _t("Order total must be greater than 0 to complete your order."),
                });
                return;
            }
            const total = parseFloat(totalEl.dataset.totalPalletRoom);
            if (window.location.pathname.endsWith('/shop/cart') && !Number.isNaN(total) && !(total >= 25.5 && total <= 26.0)) {
                ev.preventDefault();
                ev.stopPropagation();
                this.dialog.add(ConfirmationDialog, {
                    title: _t("Pallet Room Warning"),
                    body: _t(
                        "Total pallet room is %s, which is not between 25.5 and 26.0 (Full Truck). Do you want to continue?",
                        total,
                    ),
                    confirmLabel: _t("Continue"),
                    cancelLabel: _t("Cancel"),
                    confirm: () => {
                        window.location.href = href;
                    },
                });
            }
        },

        // Snap typed quantity, update cart via set_qty RPC, and refresh the navbar cart badge.
        async _syncInputCartQty($input, forceMinStep = false) {
            this._snapQtyToStep($input);
            const productId = parseInt(
                $input.data('product-id') || $input.closest('form').find('input[name="product_id"]').val(),
                10,
            );
            if (!productId) {
                return;
            }
            const step = parseFloat($input.data('step') || 1);
            let qty = Math.max(0, parseFloat($input.val() || 0));
            if (forceMinStep && qty <= 0) {
                qty = step;
            }
            const data = await rpc('/shop/cart/update_json', {
                product_id: productId,
                set_qty: qty,
                display: false,
                force_create: true,
            });
            if (data) {
                const newQty = data.quantity || 0;
                $input.val(newQty);
                this._updateShopListRow($input, newQty);
                wSaleUtils.updateCartNavBar(data);
            }
        },

        // Recalculate Pack Price and Pallet Room on the /shop list row when quantity changes.
        _updateShopListRow($input, qty) {
            const $metrics = $input.closest('.js_shop_list_metrics');
            if (!$metrics.length) {
                return;
            }
            const unitPrice = parseFloat($metrics.data('unit-price') || 0);
            const packQty = parseFloat($metrics.data('pack-qty') || 0);
            const palletQty = parseFloat($metrics.data('pallet-qty') || 0);
            const symbol = $metrics.data('currency-symbol') || '';
            const position = $metrics.data('currency-position') || 'before';
            const effectiveQty = qty > 0 ? qty : packQty;

            const $packPrice = $metrics.find('.js_shop_pack_price');
            if (effectiveQty > 0) {
                const formatted = (unitPrice * effectiveQty).toFixed(2);
                $packPrice.text(position === 'after' ? `${formatted} ${symbol}` : `${symbol} ${formatted}`);
            } else {
                $packPrice.text('-');
            }

            const $palletRoom = $metrics.find('.js_shop_pallet_room');
            if (effectiveQty > 0 && palletQty > 0) {
                $palletRoom.text(String(parseFloat((effectiveQty / palletQty).toFixed(6))));
            } else {
                $palletRoom.text('-');
            }
        },

        // Snap manual /shop list quantity edits to pack multiples and sync with the cart via RPC.
        async _onChangeShopListQty(ev) {
            await this._syncInputCartQty($(ev.currentTarget));
        },

        // Round positive typed quantities up to the nearest multiple of data-step, clamped to [min, max].
        _snapQtyToStep($input) {
            const step = parseFloat($input.data('step') || 1);
            if (step <= 1) {
                return;
            }
            const min = parseFloat($input.data('min') || 0);
            const max = parseFloat($input.data('max') || Infinity);
            const rawVal = parseFloat($input.val());
            const val = Number.isNaN(rawVal) ? min : rawVal;
            const quantity = val <= 0
                ? (min > 0 ? min : 0)
                : Math.max(min, Math.min(max, Math.ceil(val / step) * step));
            if (quantity !== rawVal) {
                $input.val(quantity);
            }
        },

        // Snap typed quantity on the product detail page and sync with the cart.
        async _onChangeAddQuantity(ev) {
            const _super = this._super.bind(this);
            await this._syncInputCartQty($(ev.currentTarget));
            return _super(...arguments);
        },

        // Sync product detail page Add to Cart click with set_qty so it does not double-add cart_qty.
        async _onClickAdd(ev) {
            const $target = $(ev.currentTarget);
            if ($target.is('#add_to_cart')) {
                ev.preventDefault();
                const $input = $target.closest('form').find('input[name="add_qty"]');
                await this._syncInputCartQty($input, true);
                return;
            }
            return this._super(...arguments);
        },

        // Snap typed quantity on /shop/cart before base Odoo sends the cart update RPC.
        _onChangeCartQuantity(ev) {
            this._snapQtyToStep($(ev.currentTarget));
            return this._super(...arguments);
        },
    });
}