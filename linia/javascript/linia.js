/* linia storefront behaviour. Depends on the jQuery that ships with ocStore. */
(function ($) {
  "use strict";

  if (!$) {
    return;
  }

  $.fn.button = function (action) {
    return this.each(function () {
      var $el = $(this);
      if (action === "loading") {
        if ($el.data("linia-label") == null) {
          $el.data("linia-label", $el.is("input") ? $el.val() : $el.html());
        }
        var text = $el.attr("data-loading-text") || $el.data("loading-text") || "…";
        if ($el.is("input")) {
          $el.val(text);
        } else {
          $el.text(text);
        }
        $el.prop("disabled", true);
      } else if (action === "reset") {
        var original = $el.data("linia-label");
        if (original != null) {
          if ($el.is("input")) {
            $el.val(original);
          } else {
            $el.html(original);
          }
        }
        $el.prop("disabled", false);
      }
    });
  };

  $.fn.modal = function (action) {
    return this.each(function () {
      var $modal = $(this);
      if (!$modal.hasClass("modal")) {
        $modal.addClass("modal");
      }
      if (action === "hide") {
        $modal.removeClass("is-open").attr("hidden", true);
      } else {
        $modal.removeAttr("hidden").addClass("is-open");
        var focusable = $modal.find("button, a, input, select, textarea").filter(":visible").first();
        if (focusable.length) {
          focusable.trigger("focus");
        }
      }
    });
  };

  function getURLVar(key) {
    var query = String(document.location).split("?");
    if (!query[1]) {
      return "";
    }
    var parts = query[1].split("&");
    for (var i = 0; i < parts.length; i++) {
      var pair = parts[i].split("=");
      if (pair[0] === key) {
        return pair[1] || "";
      }
    }
    return "";
  }

  function alertBox(kind, message) {
    var cls = kind === "ok" ? "alert alert-ok" : "alert alert-error";
    return '<div class="' + cls + '" role="status">' + message +
      '<button type="button" class="alert-close" data-dismiss="alert" aria-label="×">×</button></div>';
  }

  function showPageAlert(kind, message) {
    $(".alert").remove();
    var $anchor = $(".crumbs").first();
    if (!$anchor.length) {
      $anchor = $("#content");
    }
    $anchor.before(alertBox(kind, message));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refreshCart(totalHtml) {
    if (totalHtml) {
      $("#cart-total").text(totalHtml);
    }
    $.get("index.php?route=common/cart/info", function (html) {
      var $next = $(html).filter("#cart");
      if (!$next.length) {
        $next = $(html).find("#cart");
      }
      if ($next.length) {
        $("#cart").replaceWith($next);
      }
    });
  }

  window.cart = {
    add: function (productId, quantity) {
      $.ajax({
        url: "index.php?route=checkout/cart/add",
        type: "post",
        data: "product_id=" + productId + "&quantity=" + (typeof quantity !== "undefined" ? quantity : 1),
        dataType: "json",
        success: function (json) {
          $(".alert, .note-error").remove();
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.success) {
            showPageAlert("ok", json.success);
            refreshCart(json.total);
          }
        },
        error: function (xhr, ajaxOptions, thrownError) {
          alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
        }
      });
    },
    update: function (key, quantity) {
      $.ajax({
        url: "index.php?route=checkout/cart/edit",
        type: "post",
        data: "key=" + key + "&quantity=" + (typeof quantity !== "undefined" ? quantity : 1),
        dataType: "json",
        success: function (json) {
          if (getURLVar("route") === "checkout/cart" || getURLVar("route") === "checkout/checkout") {
            location = "index.php?route=checkout/cart";
          } else {
            refreshCart(json.total);
          }
        },
        error: function (xhr, ajaxOptions, thrownError) {
          alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
        }
      });
    },
    remove: function (key) {
      $.ajax({
        url: "index.php?route=checkout/cart/remove",
        type: "post",
        data: "key=" + key,
        dataType: "json",
        success: function (json) {
          if (getURLVar("route") === "checkout/cart" || getURLVar("route") === "checkout/checkout") {
            location = "index.php?route=checkout/cart";
          } else {
            refreshCart(json.total);
          }
        },
        error: function (xhr, ajaxOptions, thrownError) {
          alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
        }
      });
    }
  };

  window.voucher = {
    add: function () {},
    remove: function (key) {
      cart.remove(key);
    }
  };

  window.wishlist = {
    add: function (productId) {
      $.ajax({
        url: "index.php?route=account/wishlist/add",
        type: "post",
        data: "product_id=" + productId,
        dataType: "json",
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.success) {
            showPageAlert("ok", json.success);
            $("#wishlist-total").text(json.total);
          }
        },
        error: function (xhr, ajaxOptions, thrownError) {
          alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
        }
      });
    },
    remove: function () {}
  };

  window.compare = {
    add: function (productId) {
      $.ajax({
        url: "index.php?route=product/compare/add",
        type: "post",
        data: "product_id=" + productId,
        dataType: "json",
        success: function (json) {
          if (json.success) {
            showPageAlert("ok", json.success);
            $("#compare-total").text(json.total);
          }
        },
        error: function (xhr, ajaxOptions, thrownError) {
          alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
        }
      });
    },
    remove: function () {}
  };

  window.liniaZones = function (options) {
    var $country = $(options.country);
    var $zone = $(options.zone);
    if (!$country.length || !$zone.length) {
      return;
    }
    $country.on("change", function () {
      $.ajax({
        url: options.url + this.value,
        dataType: "json",
        success: function (json) {
          if (options.postcode) {
            var $field = $(options.postcode).closest(".field, .form-group");
            $field.toggleClass("is-required required", String(json.postcode_required) === "1");
          }
          var html = '<option value="">' + options.selectText + "</option>";
          if (json.zone && json.zone.length) {
            for (var i = 0; i < json.zone.length; i++) {
              var selected = String(json.zone[i].zone_id) === String(options.zoneId) ? " selected" : "";
              html += '<option value="' + json.zone[i].zone_id + '"' + selected + ">" + json.zone[i].name + "</option>";
            }
          } else {
            html += '<option value="0" selected>' + options.noneText + "</option>";
          }
          $zone.html(html);
        }
      });
    }).trigger("change");
  };

  window.liniaSortFields = function (root) {
    var $root = $(root);
    $root.find(".form-group[data-sort]").detach().each(function () {
      var sort = parseInt($(this).attr("data-sort"), 10);
      var $groups = $root.find(".form-group");
      var length = $groups.length;
      if (sort >= 0 && sort <= length) {
        $groups.eq(sort).before(this);
      } else if (sort > length || sort === length) {
        $root.find(".form-group:last").after(this);
      } else if (sort < -length) {
        $root.find(".form-group:first").before(this);
      }
    });
  };

  window.liniaCustomGroup = function (route, root) {
    var $radios = $(root).find("input[name='customer_group_id']");
    if (!$radios.length) {
      return;
    }
    $radios.on("change", function () {
      $.ajax({
        url: route + this.value,
        dataType: "json",
        success: function (json) {
          $(root).find(".custom-field").hide().removeClass("is-required required");
          for (var i = 0; i < json.length; i++) {
            var field = json[i];
            var $box = $(root).find("#custom-field" + field.custom_field_id + ", #payment-custom-field" + field.custom_field_id);
            $box.show();
            if (field.required) {
              $box.addClass("is-required required");
            }
          }
        }
      });
    });
    $radios.filter(":checked").trigger("change");
  };

  function bindUpload(selector) {
    $(document).on("click", selector, function () {
      var $button = $(this);
      $("#form-upload").remove();
      $("body").prepend('<form enctype="multipart/form-data" id="form-upload" hidden><input type="file" name="file"></form>');
      $("#form-upload input[name='file']").trigger("click");
      if (window.liniaUploadTimer) {
        clearInterval(window.liniaUploadTimer);
      }
      window.liniaUploadTimer = setInterval(function () {
        if ($("#form-upload input[name='file']").val() === "") {
          return;
        }
        clearInterval(window.liniaUploadTimer);
        $.ajax({
          url: "index.php?route=tool/upload",
          type: "post",
          dataType: "json",
          data: new FormData($("#form-upload")[0]),
          cache: false,
          contentType: false,
          processData: false,
          beforeSend: function () { $button.button("loading"); },
          complete: function () { $button.button("reset"); },
          success: function (json) {
            $button.parent().find(".note-error, .text-danger").remove();
            var $input = $button.closest(".field, .form-group").find("input[type='hidden'], input[name^='custom_field'], input[name^='option']").first();
            if (json.error) {
              $input.after('<div class="note-error text-danger">' + json.error + "</div>");
            }
            if (json.success) {
              alert(json.success);
              $input.val(json.code);
            }
          }
        });
      }, 400);
    });
  }

  $.fn.autocomplete = function (option) {
    return this.each(function () {
      var element = this;
      var settings = $.extend({ minLength: 1 }, option);
      var items = {};
      $(element).attr("autocomplete", "off");
      var $list = $('<ul class="suggest-list" hidden></ul>');
      $(element).after($list);
      $(element).parent().addClass("suggest");

      function hide() { $list.attr("hidden", true).empty(); }

      $(element).on("input focus", function () {
        clearTimeout(element.liniaTimer);
        element.liniaTimer = setTimeout(function () {
          settings.source($(element).val(), function (json) {
            items = {};
            $list.empty();
            if (!json || !json.length) {
              hide();
              return;
            }
            for (var i = 0; i < json.length; i++) {
              items[json[i].value] = json[i];
              $list.append('<li><a href="#" data-value="' + json[i].value + '">' + json[i].label + "</a></li>");
            }
            $list.removeAttr("hidden");
          });
        }, 200);
      });

      $list.on("click", "a", function (event) {
        event.preventDefault();
        var value = $(this).attr("data-value");
        if (items[value] && settings.select) {
          settings.select(items[value]);
        }
        hide();
      });

      $(element).on("blur", function () {
        setTimeout(hide, 200);
      });
    });
  };

  function stepInputs(step) {
    return $(step).find("input[type='text'], input[type='email'], input[type='tel'], input[type='date'], input[type='time'], input[type='datetime-local'], input[type='password'], input[type='hidden'], input[type='checkbox']:checked, input[type='radio']:checked, textarea, select");
  }

  function markErrors(scope, errors, prefix) {
    $(scope).find(".note-error, .text-danger").remove();
    $(scope).find(".field, .form-group").removeClass("is-invalid has-error");
    if (!errors) {
      return;
    }
    if (errors.warning) {
      $(scope).find(".step-body").first().prepend(alertBox("error", errors.warning));
    }
    Object.keys(errors).forEach(function (key) {
      if (key === "warning" || typeof errors[key] === "object") {
        return;
      }
      var id = prefix + key.replace("_", "-");
      var $element = $(id);
      if ($element.length) {
        $element.after('<div class="note-error text-danger">' + errors[key] + "</div>");
        $element.closest(".field, .form-group").addClass("is-invalid has-error");
      }
    });
  }

  function openStep(id) {
    $(".step").removeClass("is-open");
    $(id).addClass("is-open");
    var top = $(id).offset();
    if (top) {
      window.scrollTo({ top: top.top - 12, behavior: "smooth" });
    }
  }

  function loadStep(id, url, done) {
    $.ajax({
      url: url,
      dataType: "html",
      success: function (html) {
        $(id).find(".step-body").html(html);
        openStep(id);
        if (done) {
          done(html);
        }
      },
      error: function (xhr, ajaxOptions, thrownError) {
        alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
      }
    });
  }

  function initCheckout() {
    var $root = $("#checkout-checkout");
    if (!$root.length) {
      return;
    }
    var logged = $root.attr("data-logged") === "1";
    var shipping = $root.attr("data-shipping") === "1";

    function clearLaterSteps(from) {
      var order = ["#collapse-shipping-address", "#collapse-shipping-method", "#collapse-payment-method", "#collapse-checkout-confirm"];
      var start = order.indexOf(from);
      if (start < 0) {
        start = 0;
      }
      for (var i = start; i < order.length; i++) {
        $(order[i]).removeClass("is-open").find(".step-body").empty();
      }
    }

    if (!logged) {
      loadStep("#collapse-checkout-option", "index.php?route=checkout/login");
    } else {
      loadStep("#collapse-payment-address", "index.php?route=checkout/payment_address");
    }

    $(document).on("click", "#button-account", function () {
      var account = $("input[name='account']:checked").val() || "register";
      var title = account === "register" ? $root.attr("data-title-account") : $root.attr("data-title-payment");
      $("#collapse-payment-address .step-title").text(title);
      loadStep("#collapse-payment-address", "index.php?route=checkout/" + account);
    });

    $(document).on("click", "#button-login", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/login/save",
        type: "post",
        data: stepInputs("#collapse-checkout-option"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.error) {
            markErrors("#collapse-checkout-option", { warning: json.error.warning, email: json.error.warning, password: json.error.warning }, "#input-");
          }
        }
      });
    });

    $(document).on("keydown", "#collapse-checkout-option input", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        $("#button-login").trigger("click");
      }
    });

    function afterAccount(buttonSelector) {
      $(document).on("click", buttonSelector, function () {
        var $button = $(this);
        var route = buttonSelector === "#button-guest" ? "checkout/guest/save" : "checkout/register/save";
        $.ajax({
          url: "index.php?route=" + route,
          type: "post",
          data: stepInputs("#collapse-payment-address"),
          dataType: "json",
          beforeSend: function () { $button.button("loading"); },
          complete: function () { $button.button("reset"); },
          success: function (json) {
            if (json.redirect) {
              location = json.redirect;
              return;
            }
            if (json.error) {
              markErrors("#collapse-payment-address", json.error, "#input-payment-");
              return;
            }
            var sameAddress = $("#collapse-payment-address input[name='shipping_address']:checked").length > 0;
            if (shipping) {
              if (sameAddress) {
                loadStep("#collapse-shipping-method", "index.php?route=checkout/shipping_method");
                $.get("index.php?route=checkout/shipping_address", function (html) {
                  $("#collapse-shipping-address .step-body").html(html);
                });
              } else {
                loadStep("#collapse-shipping-address", "index.php?route=checkout/shipping_address");
              }
            } else {
              loadStep("#collapse-payment-method", "index.php?route=checkout/payment_method");
            }
            clearLaterSteps(shipping ? (sameAddress ? "#collapse-payment-method" : "#collapse-shipping-method") : "#collapse-checkout-confirm");
            $.get("index.php?route=checkout/payment_address", function (html) {
              $("#collapse-payment-address .step-body").html(html);
              $("#collapse-payment-address .step-title").text($root.attr("data-title-payment"));
            });
          }
        });
      });
    }

    afterAccount("#button-register");
    afterAccount("#button-guest");

    $(document).on("click", "#button-guest-shipping", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/guest_shipping/save",
        type: "post",
        data: stepInputs("#collapse-shipping-address"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.error) {
            markErrors("#collapse-shipping-address", json.error, "#input-shipping-");
            return;
          }
          loadStep("#collapse-shipping-method", "index.php?route=checkout/shipping_method");
          clearLaterSteps("#collapse-payment-method");
        }
      });
    });

    $(document).on("click", "#button-payment-address", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/payment_address/save",
        type: "post",
        data: stepInputs("#collapse-payment-address"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.error) {
            markErrors("#collapse-payment-address", json.error, "#input-payment-");
            return;
          }
          if (shipping) {
            loadStep("#collapse-shipping-address", "index.php?route=checkout/shipping_address");
            clearLaterSteps("#collapse-shipping-method");
          } else {
            loadStep("#collapse-payment-method", "index.php?route=checkout/payment_method");
            clearLaterSteps("#collapse-checkout-confirm");
          }
        }
      });
    });

    $(document).on("click", "#button-shipping-address", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/shipping_address/save",
        type: "post",
        data: stepInputs("#collapse-shipping-address"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.error) {
            markErrors("#collapse-shipping-address", json.error, "#input-shipping-");
            return;
          }
          loadStep("#collapse-shipping-method", "index.php?route=checkout/shipping_method");
          clearLaterSteps("#collapse-payment-method");
        }
      });
    });

    $(document).on("click", "#button-shipping-method", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/shipping_method/save",
        type: "post",
        data: stepInputs("#collapse-shipping-method"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.error) {
            var warning = json.error.warning || json.error;
            $("#collapse-shipping-method .step-body").prepend(alertBox("error", warning));
            return;
          }
          loadStep("#collapse-payment-method", "index.php?route=checkout/payment_method");
          clearLaterSteps("#collapse-checkout-confirm");
        }
      });
    });

    $(document).on("click", "#button-payment-method", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/payment_method/save",
        type: "post",
        data: stepInputs("#collapse-payment-method"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.redirect) {
            location = json.redirect;
            return;
          }
          if (json.error) {
            var warning = json.error.warning || "";
            if (warning) {
              $("#collapse-payment-method .step-body").prepend(alertBox("error", warning));
            }
            return;
          }
          loadStep("#collapse-checkout-confirm", "index.php?route=checkout/confirm");
        }
      });
    });
  }

  function initProduct() {
    var $form = $("#product");
    if (!$form.length) {
      return;
    }
    $("#button-cart").on("click", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=checkout/cart/add",
        type: "post",
        data: $form.find("input[type='text'], input[type='hidden'], input[type='radio']:checked, input[type='checkbox']:checked, input[type='date'], input[type='time'], input[type='datetime-local'], select, textarea"),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          $(".note-error, .text-danger, .alert").remove();
          $(".field, .form-group").removeClass("is-invalid has-error");
          if (json.error) {
            if (json.error.option) {
              Object.keys(json.error.option).forEach(function (key) {
                var $element = $("#input-option" + String(key).replace("_", "-"));
                $element.after('<div class="note-error text-danger">' + json.error.option[key] + "</div>");
                $element.closest(".field").addClass("is-invalid");
              });
            }
            if (json.error.recurring) {
              $("select[name='recurring_id']").after('<div class="note-error text-danger">' + json.error.recurring + "</div>");
            }
            if (json.error.quantity) {
              $("#input-quantity").after('<div class="note-error text-danger">' + json.error.quantity + "</div>");
            }
          }
          if (json.success) {
            showPageAlert("ok", json.success);
            refreshCart(json.total);
          }
        },
        error: function (xhr, ajaxOptions, thrownError) {
          alert(thrownError + "\r\n" + xhr.statusText + "\r\n" + xhr.responseText);
        }
      });
    });

    $("select[name='recurring_id'], #input-quantity").on("change", function () {
      $.ajax({
        url: "index.php?route=product/product/getRecurringDescription",
        type: "post",
        data: $("input[name='product_id'], #input-quantity, select[name='recurring_id']"),
        dataType: "json",
        success: function (json) {
          $("#recurring-description").html(json.success || "");
        }
      });
    });
  }

  function initReviews(route, idName, idValue) {
    if (!$("#review").length || !idValue) {
      return;
    }
    $("#review").load("index.php?route=" + route + "/review&" + idName + "=" + idValue);
    $(document).on("click", "#review .pagination a", function (event) {
      event.preventDefault();
      $("#review").load(this.href);
    });
    $("#button-review").on("click", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=" + route + "/write&" + idName + "=" + idValue,
        type: "post",
        dataType: "json",
        data: $("#form-review").serialize(),
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          $(".alert, .note-error").remove();
          if (json.error) {
            $("#form-review").prepend(alertBox("error", json.error));
          }
          if (json.success) {
            $("#form-review").prepend(alertBox("ok", json.success));
            $("input[name='name'], textarea[name='text']").val("");
            $("input[name='rating']").prop("checked", false);
          }
        }
      });
    });
  }

  $(function () {
    $("#search-form").on("submit", function (event) {
      event.preventDefault();
      var value = $.trim($("#search-input").val());
      var url = $("base").attr("href") + "index.php?route=product/search";
      if (value) {
        url += "&search=" + encodeURIComponent(value);
      }
      location = url;
    });

    $(".switchers select").on("change", function () {
      $(this.form).trigger("submit");
    });

    $(".catnav-toggle").on("click", function () {
      var open = $(".catnav").toggleClass("is-open").hasClass("is-open");
      $(this).attr("aria-expanded", open ? "true" : "false");
    });

    $(document).on("click", "#cart-toggle", function () {
      $("#cart").toggleClass("is-open");
      var open = $("#cart").hasClass("is-open");
      $(this).attr("aria-expanded", open ? "true" : "false");
    });

    $(document).on("click", function (event) {
      if (!$(event.target).closest("#cart").length) {
        $("#cart").removeClass("is-open");
        $("#cart-toggle").attr("aria-expanded", "false");
      }
    });

    $("#list-view, #grid-view").on("click", function () {
      var list = this.id === "list-view";
      $("#product-list").toggleClass("is-list", list);
      $("#list-view, #grid-view").attr("aria-pressed", "false");
      $(this).attr("aria-pressed", "true");
      try {
        localStorage.setItem("linia-display", list ? "list" : "grid");
      } catch (error) {}
    });

    try {
      if (localStorage.getItem("linia-display") === "list") {
        $("#list-view").trigger("click");
      }
    } catch (error) {}

    $(".tabs").on("click", "button", function () {
      var id = $(this).attr("aria-controls");
      $(this).closest(".tabs").find("button").attr("aria-selected", "false");
      $(this).attr("aria-selected", "true");
      $(this).closest(".content, .product, body").find(".tab-panel").attr("hidden", true);
      $("#" + id).removeAttr("hidden");
    });

    $(".thumbs button").on("click", function () {
      var full = $(this).attr("data-full");
      var thumb = $(this).attr("data-thumb");
      $("#gallery-image").attr("src", thumb || full);
      $("#gallery-open").attr("href", full);
    });

    $("#gallery-open").on("click", function (event) {
      event.preventDefault();
      var src = $(this).attr("href");
      var alt = $("#gallery-image").attr("alt") || "";
      $("#linia-dialog").remove();
      $("body").append(
        '<div id="linia-dialog" class="modal is-open" role="dialog">' +
        '<div class="dialog-card"><div class="dialog-head"><h2>' + alt + '</h2>' +
        '<button type="button" class="alert-close" data-dismiss="modal">×</button></div>' +
        '<img src="' + src + '" alt=""></div></div>'
      );
    });

    $(document).on("click", "[data-dismiss='alert']", function () {
      $(this).closest(".alert").remove();
    });

    $(document).on("click", "[data-dismiss='modal'], .modal", function (event) {
      if (event.target === this || $(event.target).is("[data-dismiss='modal']")) {
        $(this).closest(".modal").removeClass("is-open");
        if (this.id === "linia-dialog") {
          $(this).remove();
        }
      }
    });

    $(document).on("keydown", function (event) {
      if (event.key === "Escape") {
        $(".modal.is-open").removeClass("is-open");
        $("#linia-dialog").remove();
        $("#cart").removeClass("is-open");
      }
    });

    $(document).on("click", "a.agree", function (event) {
      event.preventDefault();
      var title = $(this).text();
      $.get($(this).attr("href"), function (html) {
        $("#linia-dialog").remove();
        $("body").append(
          '<div id="linia-dialog" class="modal is-open" role="dialog" aria-modal="true">' +
          '<div class="dialog-card"><div class="dialog-head"><h2>' + title + '</h2>' +
          '<button type="button" class="alert-close" data-dismiss="modal">×</button></div>' +
          '<div class="prose">' + html + "</div></div></div>"
        );
      });
    });

    $(".slider").each(function () {
      var $slider = $(this);
      var $slides = $slider.find(".slider-slide");
      if ($slides.length < 2) {
        return;
      }
      var index = 0;
      var row = $slider.hasClass("is-row");
      function show(next) {
        index = (next + $slides.length) % $slides.length;
        if (row) {
          var visible = window.matchMedia("(max-width: 860px)").matches ? 2 : (window.matchMedia("(max-width: 1100px)").matches ? 3 : 5);
          var offset = Math.min(index, Math.max(0, $slides.length - visible));
          $slider.find(".slider-track").css("transform", "translateX(" + (-offset * (100 / visible)) + "%)");
        } else {
          $slides.hide().eq(index).show();
        }
      }
      if (!row) {
        $slides.hide().eq(0).show();
      }
      $slider.find("[data-slide='next']").on("click", function () { show(index + 1); });
      $slider.find("[data-slide='prev']").on("click", function () { show(index - 1); });
      var timer = setInterval(function () { show(index + 1); }, 5000);
      $slider.on("mouseenter focusin", function () { clearInterval(timer); });
    });

    $("input[name='payment_address']").on && $(document).on("change", "input[name='payment_address']", function () {
      var existing = this.value === "existing";
      $("#payment-existing").toggle(existing);
      $("#payment-new").toggle(!existing);
    });
    $(document).on("change", "input[name='shipping_address']", function () {
      if ($(this).closest("#collapse-shipping-address, #shipping-address-form").length && this.value) {
        var existing = this.value === "existing";
        $("#shipping-existing").toggle(existing);
        $("#shipping-new").toggle(!existing);
      }
    });

    $(document).on("change", "input[name='payment']", function () {
      $("#payment-cheque, #payment-paypal, #payment-bank").hide();
      $("#payment-" + this.value).show();
    });

    bindUpload("button[id^='button-upload'], button[id^='button-custom-field'], button[id^='button-payment-custom-field'], button[id^='button-shipping-custom-field'], button[id^='button_payment_custom_field'], button[id^='button_shipping_custom_field']");

    initCheckout();
    initProduct();

    if ($("#product-product").length && $("#review").length) {
      initReviews("product/product", "product_id", $("#product-product").attr("data-product-id"));
    }
    if ($("#blog-article").length && $("#review").length) {
      initReviews("blog/article", "article_id", $("#blog-article").attr("data-article-id"));
    }

    $("#button-search").on("click", function () {
      var url = $("base").attr("href") + "index.php?route=product/search";
      var search = $("#input-search").val();
      if (search) {
        url += "&search=" + encodeURIComponent(search);
      }
      var category = $("select[name='category_id']").val();
      if (category > 0) {
        url += "&category_id=" + category;
      }
      if ($("input[name='sub_category']:checked").length) {
        url += "&sub_category=true";
      }
      if ($("input[name='description']:checked").length) {
        url += "&description=true";
      }
      location = url;
    });

    $("#button-filter").on("click", function () {
      var filter = [];
      $("input[name^='filter']:checked").each(function () {
        filter.push(this.value);
      });
      var action = $(this).attr("data-action") || "";
      location = action + "&filter=" + filter.join(",");
    });

    $(document).on("click", "#button-coupon", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=extension/total/coupon/coupon",
        type: "post",
        data: "coupon=" + encodeURIComponent($("#input-coupon").val()),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.error) { showPageAlert("error", json.error); }
          if (json.redirect) { location = json.redirect; }
        }
      });
    });

    $(document).on("click", "#button-voucher", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=extension/total/voucher/voucher",
        type: "post",
        data: "voucher=" + encodeURIComponent($("#input-voucher").val()),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.error) { showPageAlert("error", json.error); }
          if (json.redirect) { location = json.redirect; }
        }
      });
    });

    $(document).on("click", "#button-reward", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=extension/total/reward/reward",
        type: "post",
        data: "reward=" + encodeURIComponent($("#input-reward").val()),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          if (json.error) { showPageAlert("error", json.error); }
          if (json.redirect) { location = json.redirect; }
        }
      });
    });

    $(document).on("click", "#button-quote", function () {
      var $button = $(this);
      $.ajax({
        url: "index.php?route=extension/total/shipping/quote",
        type: "post",
        data: "country_id=" + $("select[name='country_id']").val() + "&zone_id=" + $("select[name='zone_id']").val() + "&postcode=" + encodeURIComponent($("input[name='postcode']").val()),
        dataType: "json",
        beforeSend: function () { $button.button("loading"); },
        complete: function () { $button.button("reset"); },
        success: function (json) {
          $(".quote-box, .note-error").remove();
          if (json.error) {
            if (json.error.warning) {
              showPageAlert("error", json.error.warning);
            }
            ["country", "zone", "postcode"].forEach(function (key) {
              if (json.error[key]) {
                $("#input-" + (key === "country" ? "country" : key)).after('<div class="note-error">' + json.error[key] + "</div>");
              }
            });
          }
          if (json.shipping_method) {
            var html = '<div class="quote-box">';
            Object.keys(json.shipping_method).forEach(function (code) {
              var group = json.shipping_method[code];
              html += "<h3>" + group.title + "</h3>";
              if (!group.error) {
                Object.keys(group.quote).forEach(function (quoteCode) {
                  var quote = group.quote[quoteCode];
                  html += '<label class="choice"><input type="radio" name="shipping_method" value="' + quote.code + '"> ' + quote.title + " — " + quote.text + "</label>";
                });
              } else {
                html += '<p class="note-error">' + group.error + "</p>";
              }
            });
            html += '<button type="button" id="button-shipping" class="btn btn-buy">' + ($("#button-quote").attr("data-apply") || "") + "</button></div>";
            $("#button-quote").after(html);
          }
        }
      });
    });

    $(document).on("click", "#button-shipping", function () {
      $.ajax({
        url: "index.php?route=extension/total/shipping/shipping",
        type: "post",
        data: "shipping_method=" + encodeURIComponent($("input[name='shipping_method']:checked").val() || ""),
        dataType: "json",
        success: function (json) {
          if (json.error) { showPageAlert("error", json.error); }
          if (json.redirect) { location = json.redirect; }
        }
      });
    });
  });
})(window.jQuery);
