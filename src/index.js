(function (root, factory) {
    // Support browser, AMD, and CommonJS environments
    if (typeof define === "function" && define.amd) {
        define(["jquery"], factory);
    } else if (typeof exports === "object") {
        module.exports = factory(require("jquery"));
    } else {
        // Browser global (normal <script> tag)
        root.fmpooljs = factory(root.jQuery);
    }
})(typeof self !== "undefined" ? self : this, function ($) {
    if (!$) {
        throw new Error("fmpooljs requires jQuery to be loaded first!");
    }

    //
    const version = "0.1.21";
    const script = document.currentScript;
    const config = script?.dataset;

    let colorPerStatus = [
        { color: '#746D75', status: ['Rejected', 'Abgelehnt', 'Rifiutato'] },
        { color: '#DA4949', status: ['Reported', 'Gemeldet', 'Segnalato'] },
        { color: '#9E643C', status: ['Approved', 'Genehmigt', 'Approvato', 'Erledigt'] },
        { color: '#593837', status: ['Accepted', 'Akzeptiert', 'Accettato'] },
        { color: '#B4E1FF', status: ['Analyse issue', 'Analyse der Meldung', 'Analisi richista'] },
        { color: '#000075', status: ['In progress', 'Im Gange', 'In corso', 'In Bearbeitung', 'In lavorazione'] },
        { color: '#F0E247', status: ['In review ACC', 'Prüfung in ACC', 'Verifica in ACC'] },
        { color: '#F7A82A', status: ['In review PROD', 'Prüfung in PROD', 'Verifica in PROD'] },
        { color: '#F7672A', status: ['Migration to PROD', 'Migration nach PROD', 'Migrazione in PROD'] },
        { color: '#FFACE4', status: ['Assigned', 'Beauftragt', 'Assegnato'] },
        { color: '#A167A5', status: ['Waiting on customer (Request)', 'Warten auf den Kunden (Meldung)', 'In attesa del cliente (Richiesta)'] },
        { color: '#A167A5', status: ['Waiting on customer', 'Warten auf den Kunden', 'In attesa del cliente'] },
        { color: '#CC207C', status: ['Waiting on supplier', 'Warten auf den Lieferant', 'In attesa del fornitore'] },
        { color: '#3345BD', status: ['On hold', 'In der Warteschleife', 'In attesa'] },
        { color: '#7CFEF0', status: ['Temporary Fix', 'Provisorische Reparatur', 'Correzione temporanea'] },
        { color: '#00B04F', status: ['Administratively completed', 'Administrativ abgeschlossen', 'Completato a livello amministrativo'] },
        { color: '#6BFFB8', status: ['Technically completed', 'Technisch abgeschlossen', 'Completato a livello tecnico'] },
        { color: '#0d4726', status: ['Completed', 'Abgeschlossen', 'Completato', 'Erledigt'] },
        { color: '#000000', status: ['Cancelled', 'Storniert', 'Zurückgenommen', 'Annullato'] },
    ];

    // --- Internal state ---
    let loggingEnabled = false;

    // --- Helper: controlled logger ---
    function log(...args) {
        if (loggingEnabled) {
            print("log", args);
        }
    }

    function info(...args) {
        print("info", args);
    }

    function print(prefix, args) {
        const logPrefix = `[fmpooljs:${prefix}] `
        if (args.length == 1 && (typeof args[0] === 'string' || args[0] instanceof String)) {
            console.log(logPrefix + args);
        } else {
            console.log(logPrefix, args);
        }
    }

    // ===========================================================
    // 🔧 Shared Builder — defines everything once
    // ===========================================================
    /**
     * @module sharedBuilder
     * @desc shared builder to create fmpooljs instance.
     * @param {*} win browser windwo
     * @param {*} jq jquery
     * @param {*} frame optional: current frame
     * @returns fmpooljs object
     */
    function createFmpool(win, jq, frame) {
        info("init version " + version);
        log("createFmpool", win, jq, frame, win.location?.href, frame, config);
        const session = win.sessionStorage;
        let currentWindow = win;
        let newWindow = null;
        if (frame !== undefined) {
            newWindow = frame;
        }

        info(["Configurations: ", config]);
        if (config?.hideSelector) {
            $(config.hideSelector).hide();
        }

        /**
         * @module fmpooljs
         * @desc fmpooljs uses jquery to select elements from the DOM.
         * @param {string} selector - CSS selector
         * @param {*} context - Contex
         * @returns fmpooljs object
         */
        function fmpooljs(selector, context) {
            if (newWindow != null) {
                log("reinit", newWindow, frame, currentWindow.location?.href, newWindow.location.href);
                instance = createFmpool(newWindow, newWindow.$);
                newWindow.fmpooljs = instance;
                log("Reinitialized fmpooljs for iframe context:", newWindow.location?.href || "(no href)", newWindow);
                newWindow = null;
                return instance(selector, context);
            }
            const $el = jq(selector, context);
            log("Selected elements:", selector, $el, win.location?.href);

            // --- Element-level methods ---

            /** 
             * @function readonly
             * @access public
             * @summary Sets field to readonly
             * @desc Works only with fields which are configured with "Allowed select actions: 'Pop-up and autosuggest'"
             * @returns fmpooljs object
             */
            $el.readonly = function () {
                var fieldWrapper = this;
                var input = this.find("input");
                var inputWrapper = this.find(".pss_editor_container");

                fieldWrapper.removeClass("pss_readwrite").addClass("pss_readonly");
                input
                    .removeClass("pss_field_input")
                    .addClass("pss_read_only_editor")
                    .attr("readonly", "readonly");
                inputWrapper
                    .removeClass("pss_editor_container")
                    .addClass("pss_entry_editor");
                fieldWrapper.find(".pss_actions").remove();

                log("Set element readonly:", this);
                return $el;
            };

            /**
             * @function clear
             * @access public
             * @summary Empties an input field
             * @returns fmpooljs
             */
            $el.clear = function () {
                $el.val("");
                log("Cleared element(s):", $el);
                return $el;
            };

            /** 
             * @function countAmountOfElements
             * @access public
             * @summary counts elements of given selector
             * @returns amount of elements
             */
            $el.countAmountOfElements = function () {
                const len = this.length;
                log("Counted elements:", len);
                return len;
            };

            /**
             * @function saveAmountIfElementsToSession
             * @access public
             * @summary saves the amount of elements to a session variable
             * @param {String} key name of the session variable
             * @returns fmpooljs object
             */
            $el.saveAmountIfElementsToSession = function (key) {
                const val = this.countAmountOfElements();
                session.setItem(key, val);
                log("Saved element count to session:", key, "=", val);
                return $el;
            };



            /**
             * @function readonlyOnSessionCondition
             * @access public
             * @summary Compares the value of the session storage to a given predict and set the element readonly when condition is met.
             * @param {String} key Key of session to of the value to read
             * @param {Function} predict Function for comparison
             * @returns fmpooljs object
             */
            $el.readonlyOnSessionCondition = function (key, predict) {
                const value = session.getItem(key);
                if (typeof predict === "function" ? predict(value) : value === predict) {
                    this.readonly();
                    log("Condition met for readonly:", key, value);
                } else {
                    log("Condition not met for readonly:", key, value);
                }
                return $el;
            };

            /**
             * @function saveValueToStore
             * @access public
             * @summary save the input value of the element into the session storage
             * @param {String} key key of the session storage
             * @returns fmpooljs object
             */
            $el.saveValueToStore = function (key) {
                const val = $el.val();
                log("Save value to store:", key, val);
                session.setItem(key, val);
                return $el;
            }

            /**
             * @function saveFieldValueToStore
             * @access public
             * @summary saves the value of the current selected field to the given session storage
             * @param {String} key key of the session storage
             * @returns fmpooljs object
             */
            $el.saveFieldValueToStore = function (key) {
                let val = $el.find("input").val();
                if (val === undefined) {
                    val = $el.find(".pss_field_value").text().trim();
                }
                log("Save field value to store:", key, val);
                session.setItem(key, val);
                return $el;
            }

            /**
             * @function getFieldValue
             * @access public
             * @summary gets the value of the input within the selector.
             * @returns value of the input field
             */
            $el.getFieldValue = function () {
                let inputField = $el.find("input");
                log("Try find input field", inputField);
                let val = inputField.val();
                if (val === undefined) {
                    let textField = $el.find(".pss_field_value");
                    log("Try find text field", textField);
                    val = textField.text().trim();
                }
                log("Found Field Value: " + val);
                return val;
            }

            /**
             * @function clearOnSessionValueCondition
             * @access public
             * @summary Clears input field when predict for value of given session storage key validates to true.
             * @param {String} key key of the session storage
             * @param {Function} predict compare function
             * @returns fmpooljs object
             */
            $el.clearOnSessionValueCondition = function (key, predict) {
                const value = session.getItem(key);
                log("Check condition for clear value:", key, value, predict);
                if (typeof predict === "function" ? predict(value) : value === predict) {
                    $el.clear();
                    log("Value cleared", $el);
                }
                return $el;
            }

            /**
             * @function prefillFromStore
             * @access public
             * @summary prefills field from storage and uses fillAutoCompleteTextField function
             * @param {String} key key of session storage
             * @returns fmpooljs object
             */
            $el.prefillFromStore = function (key) {
                const value = session.getItem(key);
                log("Prefill from store", key, value, $el);
                var currentValue = $el.getFieldValue();
                if (currentValue == value) {
                    log("Current value already set. Value NOT set again", currentValue, value);
                } else {
                    $el.fillAutoCompleteTextField(value);
                }
                return $el;
            }

            /**
             * @function extractOrderNumberFromText
             * @access public
             * @summary extracst the first occurrence of a order number from the text within the element.
             * @returns orderNumber
             */
            $el.extractOrderNumberFromText = function () {
                log("Extract order number from text", $el);
                if ($el) {
                    var elementText = $el.text();
                    const regEx = /\d+(\.)\d+/g;
                    var res = regEx.exec(elementText);
                    log("Regex operation", elementText, res);
                    if (res != null) {
                        return res[0];
                    }
                }
                return null;
            }

            /**
             * @function setStandardStatusColor
             * @access public
             * @summary set colors for datasets according to color definition
             * @see waitForElementToExist
             * @example 
             * // it might be needed to wait for the fusion chart container to exist (see waitForElementToExist). Should be used in the JavaScript tab of the chart.
             * fmpooljs(".fusioncharts-container").setStandardStatusColor();
             * @returns fmpooljs object
             */
            $el.setStandardStatusColor = function () {
                log("setStandardStatusColor", $el);
                for (var eleIdx = 0; eleIdx < $el.length; eleIdx++) {
                    var element = $el[eleIdx];
                    if (element.hasOwnProperty('FusionCharts')) {
                        var chart = element.FusionCharts;
                        var data = chart.getChartData('json');
                        data.dataset.forEach(setColorPerDataset);
                        log("set colors", chart, data);
                        chart.setChartData(data, 'json');
                    }
                }
                return $el;
            }

            // internal funtion
            function setColorPerDataset(dateElement) {
                for (var colorIdx = 0; colorIdx < colorPerStatus.length; colorIdx++) {
                    var colorPerStatusEntry = colorPerStatus[colorIdx];
                    for (var statusIdx = 0; statusIdx < colorPerStatusEntry.status.length; statusIdx++) {
                        let statusName = colorPerStatus[colorIdx].status[statusIdx];
                        if (statusName == dateElement.seriesname) {
                            dateElement.color = colorPerStatus[colorIdx].color;
                        }
                    }
                }
            }

            /**
             * @function addFastPaggingButtonToTable
             * @access public
             * @summary adds a pagging button to a table which goes 10 pages further or back.
             * @example 
             * // add in JS tab of List block
             * fmpooljs(this).addFastPaggingButtonToTable();
             * @returns fmpooljs object
             */
            $el.addFastPaggingButtonToTable = function () {
                if ($el.find('.pss_actiontype_prevpage').length == 0 && $el.find('.pss_actionname_nextpage').length == 0) {
                    return;
                }
                var navwrapper = $el.find('.pss_navigation');

                if ($("div.fmpooljs_spinner").length == 0) {
                    $(".pss_content").append('<div class="fmpooljs_spinner busy-outline"><div class="busy"></div></div>');

                }
                if ($("div.fmpooljs_inline_spinner").length == 0) {
                    $(".pss_nav_count").before('<div class="fmpooljs_spinner fmpooljs_inline_spinner"><div class="pss_page_header busy"></div></div>');
                }
                log("addFastPaggingButtonToTable", navwrapper, $el, fmpooljs.getSessionItem("fmpooljs_table_paging_action"));
                $el.prepend('<style>.fmpooljs_minus_ten::before { content: "\\f01f9" !important; font-family: "Planon-icons"; }</style>');
                $el.prepend('<style>.fmpooljs_plus_ten::before { content: "\\f01fc" !important; font-family: "Planon-icons"; }</style>');
                $el.prepend('<style>.fmpooljs_first_page::before { content: "\\f023b" !important; font-family: "Planon-icons"; }</style>');
                $el.prepend('<style>.fmpooljs_last_page::before { content: "\\f023a" !important; font-family: "Planon-icons"; }</style>');
                $el.prepend('<style>body div.fmpooljs_inline_spinner { position: relative; left: 0; top: 0; }</style>');
                $el.prepend('<style>body div.fmpooljs_inline_spinner .pss_page_header { padding: 0 !important; }</style>');
                $el.prepend('<style>body div.fmpooljs_inline_spinner .pss_page_header.busy::before { position: relative !important; }</style>');
                $el.prepend('<style>body.fmpooljs_table_paging_action .pss_table, body.fmpooljs_table_paging_action .pss_nav_count { display: none !important; }</style>');

                navwrapper.prepend(`<button class="fmpooljs_minus_ten pss_action pss_nav_prev" type="button" role="button" title="${getTablePaggingTooltip(TablePaggingButtonTypes.PREVIOUS)}">
                                    <span class="pss_action_label"></span></button>`);
                navwrapper.prepend(`<button class="fmpooljs_first_page pss_action pss_nav_prev" type="button" role="button" title="${getTablePaggingTooltip(TablePaggingButtonTypes.START)}">
                                    <span class="pss_action_label"></span></button>`);
                navwrapper.append(`<button class="fmpooljs_plus_ten pss_action pss_nav_next" type="button" role="button" title="${getTablePaggingTooltip(TablePaggingButtonTypes.NEXT)}">
                                    <span class="pss_action_label"></span></button>`);
                navwrapper.append(`<button class="fmpooljs_last_page pss_action pss_nav_next" type="button" role="button" title="${getTablePaggingTooltip(TablePaggingButtonTypes.END)}">
                                    <span class="pss_action_label"></span></button>`);

                var hasNext = true;
                var hasPrev = true;
                // set the correct disable status
                log("check prev button is active", $el.find('.pss_actiontype_prevpage'), $el.find('.pss_actiontype_prevpage').hasClass('pss_disabled'));
                if ($el.find('.pss_actiontype_prevpage').hasClass('pss_disabled')) {
                    hasPrev = false;
                    $el.find('.fmpooljs_minus_ten').addClass('pss_disabled');
                    $el.find('.fmpooljs_first_page').addClass('pss_disabled');
                } else {
                    $el.find('.fmpooljs_minus_ten').removeClass('pss_disabled');
                    $el.find('.fmpooljs_first_page').removeClass('pss_disabled');
                }
                log("check next button is active", $el.find('.pss_actionname_nextpage'), $el.find('.pss_actionname_nextpage').hasClass('pss_disabled'));
                if ($el.find('.pss_actionname_nextpage').hasClass('pss_disabled')) {
                    hasNext = false;
                    $el.find('.fmpooljs_plus_ten').addClass('pss_disabled');
                    $el.find('.fmpooljs_last_page').addClass('pss_disabled');
                } else {
                    $el.find('.fmpooljs_plus_ten').removeClass('pss_disabled');
                    $el.find('.fmpooljs_last_page').removeClass('pss_disabled');
                }

                var selectorForButton = fmpooljs.getSessionItem("fmpooljs_table_paging_button_selector_to_click");
                var couldBeClicked = true;
                if (fmpooljs.getSessionItem("fmpooljs_table_paging_action") == 1) {
                    $("div.fmpooljs_spinner").show();
                    $('body').addClass("fmpooljs_table_paging_action");
                    var pageStep = fmpooljs.getSessionItem("fmpooljs_table_paging_action_page");
                    pageStep++;
                    if (pageStep < 10) {
                        fmpooljs.setSessionItem("fmpooljs_table_paging_action_page", pageStep);
                        couldBeClicked = clickNextTableButton(selectorForButton, hasNext, hasPrev);
                        if (!couldBeClicked) {
                            fmpooljs.setSessionItem("fmpooljs_table_paging_action_page", 10);
                            stopPagging();
                        }
                    } else {
                        stopPagging();
                    }
                } else if (fmpooljs.getSessionItem("fmpooljs_table_paging_action") == 2) {
                    $("div.fmpooljs_spinner").show();
                    $('body').addClass("fmpooljs_table_paging_action");
                    couldBeClicked = clickNextTableButton(selectorForButton, hasNext, hasPrev);
                    if (!couldBeClicked) {
                        stopPagging();
                    }
                } else {
                    stopPagging();
                }

                /*
                for(i = 983539;i < 983539 +200; i++ ) {
                    var hex = i.toString(16);
                    $el.prepend('<style>.test_' + i + '::before { content: "\\' + hex + '" !important; font-family: "Planon-icons"; }</style>');
                    $(".pss_block_list_table").append('<div class="test_' + i + '">' + hex +'</div>');
                }
                */

                addClickActionPaggingForTable($el, ".fmpooljs_plus_ten", ".pss_actionname_nextpage", 1);
                addClickActionPaggingForTable($el, ".fmpooljs_minus_ten", ".pss_actiontype_prevpage", 1);
                addClickActionPaggingForTable($el, ".fmpooljs_last_page", ".pss_actionname_nextpage", 2);
                addClickActionPaggingForTable($el, ".fmpooljs_first_page", ".pss_actiontype_prevpage", 2);
                return $el;
            }

            const TablePaggingButtonTypes = Object.freeze({
                NEXT: 'NEXT',
                PREVIOUS: 'PREVIOUS',
                START: 'START',
                END: 'END'
            });

            const Languages = Object.freeze({
                EN: 'EN',
                IT: 'IT',
                DE: 'DE',
                FALLBACK: 'EN'
            });

            const TablePaggingButtonTooltips = Object.freeze({
                [Languages.DE]: {
                    [TablePaggingButtonTypes.NEXT]: "10 Seiten weiter",
                    [TablePaggingButtonTypes.PREVIOUS]: "10 Seiten zurück",
                    [TablePaggingButtonTypes.START]: "Zur ersten Seite",
                    [TablePaggingButtonTypes.END]: "Zur letzten Seite",
                },
                [Languages.EN]: {
                    [TablePaggingButtonTypes.NEXT]: "10 pages forward",
                    [TablePaggingButtonTypes.PREVIOUS]: "10 pages backward",
                    [TablePaggingButtonTypes.START]: "Go to first page",
                    [TablePaggingButtonTypes.END]: "Go to last page",
                },
                [Languages.IT]: {
                    [TablePaggingButtonTypes.NEXT]: "10 pagine avanti",
                    [TablePaggingButtonTypes.PREVIOUS]: "10 pagine indietro",
                    [TablePaggingButtonTypes.START]: "Alla prima pagina",
                    [TablePaggingButtonTypes.END]: "All'ultima pagina",
                }
            });

            function getTablePaggingTooltip(buttonType) {
                var lang = getLang();
                return TablePaggingButtonTooltips[lang][buttonType];
            }

            function getLang(lang) {
                var metaLang = $("html").attr("lang");
                var lang = Languages.FALLBACK;
                if (metaLang) {
                    for (const [value] of Object.entries(Languages)) {
                        if (value == metaLang.toUpperCase()) {
                            lang = value;
                        }
                    }
                }
                return lang;
            }

            function stopPagging() {
                log("stop pagging");
                fmpooljs.setSessionItem("fmpooljs_table_paging_action", 0);
                $("div.fmpooljs_spinner").hide();
                $('body').removeClass("fmpooljs_table_paging_action");
            }

            function clickNextTableButton(selector, hasNext, hasPrev) {
                log(["clickNextTableButton", selector, hasNext, hasPrev]);
                var couldBeClicked = false;
                if ((selector == ".pss_actionname_nextpage" && hasNext)
                    || (selector == ".pss_actiontype_prevpage" && hasPrev)) {
                    couldBeClicked = true;
                    waitForClickHandler(selector, () => {
                        $el.find(selector).click();
                    });
                }
                return couldBeClicked;
            }

            function waitForClickHandler(selector, callback) {
                log(["waitForClickHandler", selector, callback]);
                const interval = setInterval(() => {
                    const el = $(selector)[0];
                    if (!el) return;

                    const events = $._data(el, 'events');

                    if (events && events.click && events.click.length > 0) {
                        clearInterval(interval);
                        callback();
                    }
                }, 50);
            }

            function addClickActionPaggingForTable(currentElement, selectorForButtonClick, selectorButtonForAutomatedClick, mode) {
                log("addClickActionPaggingForTable", currentElement, selectorForButtonClick, selectorButtonForAutomatedClick);
                currentElement.find(selectorForButtonClick).on("click", function () {
                    fmpooljs.setSessionItem("fmpooljs_table_paging_action", mode);
                    fmpooljs.setSessionItem("fmpooljs_table_paging_button_selector_to_click", selectorButtonForAutomatedClick);
                    fmpooljs.setSessionItem("fmpooljs_table_paging_action_page", 0);
                    $el.find(selectorButtonForAutomatedClick).click();
                });

            }

            /**
             * @function injectPublisherButton
             * @access public
             * @summary adds a button which links to a cad viewer. Transfers information like building, floor and space to the cad pub.
             * @example 
             * // Useage for example in a "Move Request wizard" -> "Move asset" -> "JavaScript"
             * fmpooljs(this).injectPublisherButton(fmpooljs.getSessionItem("property"));
             * @param {String} building 
             * @returns 
             */
            $el.injectPublisherButton = function (building) {
                info("injectPublisherButton start");
                const $continueButton = $el.find('.pss_actiontype_continue');

                if (!$continueButton.length) {
                    log("Abort: .pss_actiontype_continue not found");
                    return;
                }
                if ($('#planon-publisher-btn').length) {
                    log("Abort: Button already exists");
                    return;
                }

                const htmlLang = $('html').attr('lang') || 'de';
                let detectedLang = 'de';
                let buttonText = 'Zum Lageplan';

                if (htmlLang.includes('it')) {
                    detectedLang = 'it';
                    buttonText = 'Alla planimetria';
                } else if (htmlLang.includes('en')) {
                    detectedLang = 'en';
                    buttonText = 'To the floor plan';
                }

                info("Language detected", { htmlLang, detectedLang });

                const $pubButton = $('<a>', {
                    id: 'planon-publisher-btn',
                    class: 'pss_action pss_button',
                    href: 'javascript:void(0);',
                    css: {
                        'background-color': '#00b2ee',
                        'color': '#ffffff',
                        'margin-left': '10px',
                        'cursor': 'pointer'
                    }
                }).append($('<span>', { class: 'pss_action_label', text: buttonText }));

                $pubButton.on('click', function (e) {
                    info("Publisher button clicked");
                    e.preventDefault();
                    if (building) {
                        const data = {
                            building: building.split(',')[1].trim(),
                            floor: '',
                        };
                        var rows = $el.find('tbody tr');
                        log("Rows found", rows);
                        if (rows.length > 0) {
                            for (var i = 0; i < rows.length; i++) {
                                var floorElement = $(rows[i]).find('.pss_fieldname_freestring2');
                                if (floorElement.length > 0) {
                                    data.floor = floorElement.text().trim().split(' - ')[0];
                                }
                            }
                        }

                        info("Results extracted", data);
                        const jsonStr = JSON.stringify(data);
                        const base64Data = btoa(unescape(encodeURIComponent(jsonStr)));
                        const url = `/case/BP/MK_PUB_02a_cad?data=${base64Data}&lang=${detectedLang}`;

                        log("Opening URL", url);
                        window.open(url, '_blank');
                    }
                });

                $continueButton.before($pubButton);
                info("Button injected");
            }

            return $el;
        }

        // --- Static helpers ---
        /**
         * @function setSessionItem
         * @access public
         * @static
         * @summary set value into session storage
         * @param {String} key key of session storage
         * @param {*} val value of session storage
         */
        fmpooljs.setSessionItem = function (key, val) {
            session.setItem(key, val);
            log("Session item set:", key, "=", val);
        };

        /**
         * @function getSessionItem
         * @access public
         * @static
         * @summary save value to session storage
         * @param {String} key key of session storage
         * @returns value of session storage
         */
        fmpooljs.getSessionItem = function (key) {
            const value = session.getItem(key);
            log("Session item get:", key, "=", value);
            return value;
        };

        /**
         * @function unevenCompare
         * @access public
         * @static
         * @summary returns a function for uneven comparison
         * @param {*} value value to compare with
         * @returns function
         */
        fmpooljs.unevenCompare = function (value) {
            const func = (el) => el != value;
            log("unevenCompare created:", func);
            return func;
        };

        /**
         * @function evenCompare
         * @access public
         * @static
         * @summary returns a function for even comparison
         * @param {*} value value to compare with
         * @returns function
         */
        fmpooljs.evenCompare = function (value) {
            const func = (el) => el == value;
            log("evenCompare created:", func);
            return func;
        };

        /**
         * @function createCustomButton
         * @access public
         * @static
         * @summary Adds a button with a link to an element
         * @param {*} text the text of the button
         * @param {*} link the link the button goes to
         * @param {*} targetSelector the selector where the button is added
         */
        fmpooljs.createCustomButton = function (text, link, targetSelector) {
            log("createCustomButton:", text, link, targetSelector);
            var addButton = `<div class='customAddContainer'>
                <a target='_blank' href='${link}' class='pss_button add_button pss_action'><span><b>${text}</b></span></a>
            </div>`;
            fmpooljs(targetSelector).append(addButton);
            $(".customAddContainer").css({ " margin-top": "-36px", "text-align": "center" });
            var a_href = $(".customAddContainer a").attr('href');
            log("link set to: ", a_href);
        };

        /**
         * @function getEnvoirmentUrl
         * @access public
         * @static
         * @summary retuns the current url
         * @returns url of the envoirment
         */
        fmpooljs.getEnvoirmentUrl = function () {
            var url = location.href;
            log("getEnvoirmentUrl -> current url" + url);
            var environmentUrl = url.substring(0, url.indexOf('case'));
            log("getEnvoirmentUrl: " + environmentUrl);
            return environmentUrl;
        };

        /**
         * @function buildUrl
         * @access public
         * @static
         * @summary builds an url of the current envoirment
         * @param {*} path the second path of the url
         * @returns url
         */
        fmpooljs.buildUrl = function (path) {
            var url = fmpooljs.getEnvoirmentUrl() + path;
            log("buildUrl: " + url);
            return url;
        };

        /**
         * @function hideParent
         * @access public
         * @static
         * @summary hides the parent element where the script is added. The selector is given in the data-hide-selector attribute of the script tag
         */
        fmpooljs.hideParent = function () {
            log("hideParent: ", config?.hideSelector);
            if (config?.hideSelector) {
                let element = $(config.hideSelector);
                log("found selector: ", element);
                element.hide();
            }
        };


        // --- Logging controls ---
        /**
         * @function enableLogging
         * @access public
         * @static
         * @summary activats logging
         */
        fmpooljs.enableLogging = function () {
            loggingEnabled = true;
            log("Logging enabled");
        };

        /**
         * @function disableLogging
         * @access public
         * @static
         * @summary deactivate logging
         */
        fmpooljs.disableLogging = function () {
            loggingEnabled = false;
            log("Logging disabled");
        };

        /**
         * @function updateCadViewer
         * @access public
         * @static
         * @summary sends put request to REST endpoint /services/sdk/platform/jaxrs/fmpool/partner/sabesapp/sabesapp/cadviewer/
         */
        fmpooljs.updateCadViewer = function (orderNumber) {
            log("updateCadViewer", orderNumber);
            if (orderNumber == null) {
                log("order number is null. request aborted");
                return;
            }
            $.ajax({
                url: '/services/sdk/platform/jaxrs/fmpool/partner/sabesapp/sabesapp/cadviewer/' + orderNumber,
                type: 'PUT',
                contentType: 'application/json',
                data: '{}',
                success: function (data) {
                    log('Updated CAD data.', data);
                }
            });

        }

        /**
         * @function waitForElementToExist
         * @access public
         * @static
         * @summary waits till the element exist (max waiting time 5000 ms).
         * @example
         * // waits till a element with class fusioncharts-container exists
         * fmpooljs.waitForElementToExist(".fusioncharts-container", 
         *  f => fmpooljs(".fusioncharts-container").setStandardStatusColor()
         * );
         * @param {String} selector select of element to appear
         * @param {Function} callback callback as a lambda function i.e.: f => myFunction()
         */
        fmpooljs.waitForElementToExist = function (selector, callback) {
            log("waitForElementToExist", selector, callback);
            fmpooljs.waitForElementToExistWithCounter(selector, callback, 0);
        }

        /**
         * @function waitForElementToExistWithCounter
         * @access public
         * @static
         * @summary waits until the element exist or the counter is reached. Counter is a number under 9. Everytime the element is not found the counter is increased and waits for 500ms. When the counter reaches 10, the waiting is aborted.
         * @example
         * // waits max 2500 ms for a element with class fusioncharts-container to exist
         * fmpooljs.waitForElementToExistWithCounter(".fusioncharts-container", 
         *  f => fmpooljs(".fusioncharts-container").setStandardStatusColor(), 
         *  5
         * );
         * @param {String} selector select of element to appear
         * @param {Function} callback callback as a lambda function i.e.: f => myFunction()
         * @param {Number} counter start value of counter. Operation repeats until counter is 10 or lower.
         */
        fmpooljs.waitForElementToExistWithCounter = function (selector, callback, counter) {
            log("waitForElementToExistWithCounter", selector, callback, counter);
            var fmElement = fmpooljs(selector);
            log(fmElement, fmElement.length);
            if (fmElement.length > 0) {
                callback();
            } else {
                counter++;
                if (counter > 10) {
                    return;
                }
                window.setTimeout(function () {
                    fmpooljs.waitForElementToExistWithCounter(selector, callback, counter);
                }, 500);
            }
        }

        /**
         * @function waitForElementToHaveValue
         * @access public
         * @static
         * @summary waits till the element has a value (max waiting time 5000 ms).
         * @example
         * // waits till a element with class fusioncharts-container exists
         * fmpooljs.waitForElementToHaveValue('.pss_fieldname_propertyref', 
         *      () => {
         *      fmpooljs(this).prefillFromStore("department").readonly();
         * })
         * @param {*} selector from element where the value is read. (It is read by getFieldValue)
         * @param {*} callback the method to call after element has a value
         */
        fmpooljs.waitForElementToHaveValue = function (selector, callback) {
            log("waitForElementToHaveValue", selector, callback);
            fmpooljs.waitForElementToHaveValueWithCounter(selector, callback, 0);
        }

        /**
         * @function waitForElementToHaveValueWithCounter
         * @access public
         * @static
         * @summary waits till the element has a value (max waiting time 5000 ms).
         * @example
         * // waits till a element with class fusioncharts-container exists
         * fmpooljs.waitForElementToHaveValue('.pss_fieldname_propertyref', 
         *      () => {
         *      fmpooljs(this).prefillFromStore("department").readonly();
         * })
         * @param {*} selector from element where the value is read. (It is read by getFieldValue)
         * @param {*} callback the method to call after element has a value
         * @param {Number} counter start value of counter. Operation repeats until counter is 10 or lower.
         */
        fmpooljs.waitForElementToHaveValueWithCounter = function (selector, callback, counter) {
            log("waitForElementToHaveValueWithCounter", selector, callback, counter);
            var fmElement = fmpooljs(selector);
            var actualValue = fmElement.getFieldValue();
            log(fmElement, actualValue);
            if (actualValue != "") {
                callback();
            } else {
                counter++;
                if (counter > 10) {
                    return;
                }
                window.setTimeout(function () {
                    fmpooljs.waitForElementToHaveValueWithCounter(selector, callback, counter);
                }, 500);
            }
        }



        fmpooljs.version = version;

        return fmpooljs;
    }

    // ===========================================================
    // Main instance (for the parent window)
    // ===========================================================
    let instance = createFmpool(window, $);

    instance.reinitialize = function (win, jq) {
        if (!win || !jq) {
            console.error("[fmpooljs] reinitialize() requires a window and jQuery instance.");
            return null;
        }
        const newFmpool = createFmpool(win, jq);
        win.fmpooljs = newFmpool;
        log("Reinitialized fmpooljs for iframe context:", win.location?.href || "(no href)");
        return newFmpool;
    };

    instance.exposeToIframes = function () {
        if (!window.frames || window.frames.length === 0) {
            log("No iframes found in this window");
            return;
        }

        const frames = Array.from(window.frames);
        let count = 0;

        for (let i = 0; i < frames.length; i++) {
            const frame = frames[i];
            try {
                frame.fmpooljs = createFmpool(window, $, frame);
                log("Attached fmpooljs to iframe:", frame.location?.href || "(no href)");
                count++;
            } catch (e) {
                log("Skipped cross-origin iframe:", e.message);
            }
        }

        log(`fmpooljs exposed to ${count} iframe(s)`);
    };


    // Expose version for clarity
    instance.version = version;

    return instance;
});
