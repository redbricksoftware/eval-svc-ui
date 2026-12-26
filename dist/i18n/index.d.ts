import { default as i18next } from 'i18next';
/**
 * The i18next namespace this component library registers its strings under.
 * Components call `useTranslation(EVAL_SVC_I18N_NS)` and key into this bundle.
 */
export declare const EVAL_SVC_I18N_NS = "evalSvc";
/**
 * English (default/fallback) resource bundle for the evalSvc namespace. Exported
 * so the host app (`web/`) can pre-register it at i18next init time if it
 * prefers eager registration over the provider-driven path below — and so tests
 * can seed a bare i18next instance with it.
 */
export declare const evalSvcEnResources: {
    console: {
        tabs: {
            wizard: string;
            testCases: string;
            suites: string;
            apiKeys: string;
            settings: string;
        };
        navAriaLabel: string;
    };
    list: {
        pageTitle: string;
        newButton: string;
        filters: {
            searchPlaceholder: string;
            evalTypeAll: string;
            tagsPlaceholder: string;
            enabledOnly: string;
        };
        loadMore: string;
        empty: {
            heading: string;
            cta: string;
        };
        loading: string;
        error: string;
    };
    table: {
        columns: {
            name: string;
            evalType: string;
            models: string;
            tags: string;
            lastResult: string;
            enabled: string;
            actions: string;
        };
        actions: {
            open: string;
            run: string;
            starting: string;
        };
        openAria: string;
        runAria: string;
        enabled: string;
        disabled: string;
        attachmentsBadgeOne: string;
        attachmentsBadgeMany: string;
    };
    modelsChips: {
        overflowLabel: string;
    };
    lastResult: {
        loading: string;
        noRuns: string;
        noRunsAria: string;
        running: string;
        pending: string;
        failed: string;
        runStatusAria: string;
        runFailedAria: string;
        passedAria: string;
    };
    detail: {
        tabs: {
            editor: string;
            results: string;
            history: string;
        };
        backToList: string;
        backToListAria: string;
        liveLabel: string;
        tablistAria: string;
        copyCreated: string;
        openCopy: string;
    };
    editor: {
        labels: {
            name: string;
            description: string;
            systemPrompt: string;
            userPrompt: string;
            evalType: string;
            tags: string;
            enabled: string;
        };
        placeholders: {
            name: string;
            description: string;
            systemPrompt: string;
            userPrompt: string;
            tags: string;
        };
        buttons: {
            cancel: string;
            clone: string;
            save: string;
            saveAndRun: string;
        };
        errors: {
            saveFailed: string;
            saveAndRunFailed: string;
            cloneFailed: string;
            invalid: string;
            savedButRunFailed: string;
            loadFailed: string;
        };
        status: {
            unsaved: string;
            saving: string;
            saved: string;
        };
        beforeUnloadPrompt: string;
        loading: string;
        retry: string;
        attachments: {
            label: string;
            count: string;
            addButton: string;
            uploading: string;
            inputAria: string;
            hint: string;
            removeAria: string;
            errors: {
                unsupportedType: string;
                uploadFailed: string;
            };
        };
        advanced: {
            heading: string;
            judgeOverrideLabel: string;
            useDefault: string;
            useDefaultWithModel: string;
            useOverride: string;
            programmaticNote: string;
        };
        triggers: {
            heading: string;
            subheading: string;
            scheduleToggle: string;
            cronLabel: string;
            cronPlaceholder: string;
            cronHint: string;
            presets: {
                hourly: string;
                every6h: string;
                daily: string;
                weekly: string;
            };
            nextRun: string;
            disabledWarning: string;
            webhookToggle: string;
            webhookSaveFirst: string;
            webhookTokenConfigured: string;
            webhookTokenMissing: string;
            generateToken: string;
            rotateToken: string;
            revokeToken: string;
            working: string;
            oneTimeNotice: string;
            curlLabel: string;
            copy: string;
            copied: string;
            badgeScheduled: string;
            badgeWebhook: string;
        };
    };
    evalTypePicker: {
        evalTypeLabel: string;
        optionAria: string;
        labels: {
            JSON_EXACT: string;
            JSON_SCHEMA_ONLY: string;
            JSON_REQUIRED_EXACT: string;
            JSON_REQUIRED_CLOSE: string;
            JSON_EXACT_SHAPE_CLOSE: string;
            RUBRIC: string;
            TEXT_CLOSE: string;
        };
        descriptions: {
            JSON_EXACT: string;
            JSON_SCHEMA_ONLY: string;
            JSON_REQUIRED_EXACT: string;
            JSON_REQUIRED_CLOSE: string;
            JSON_EXACT_SHAPE_CLOSE: string;
            RUBRIC: string;
            TEXT_CLOSE: string;
        };
    };
    expectedJson: {
        label: string;
        optional: string;
        agentHelper: string;
    };
    evalPrompt: {
        label: string;
        optional: string;
        placeholder: string;
        optionalPlaceholder: string;
    };
    expectedText: {
        label: string;
        helper: string;
        placeholder: string;
    };
    outputContract: {
        heading: string;
        subheading: string;
        formatLabel: string;
        formats: {
            JSON: string;
            XML: string;
            TEXT: string;
        };
        jsonLockedHint: string;
        enforcementLabel: string;
        enforcements: {
            NONE: string;
            PROMPT: string;
            NATIVE: string;
        };
        enforcementHints: {
            NONE: string;
            PROMPT: string;
            NATIVE: string;
        };
        schemaLabel: string;
        schemaHint: string;
        inferButton: string;
        sampleLabel: string;
        sampleHint: string;
        samplePlaceholderXml: string;
        samplePlaceholderJson: string;
        samplePlaceholderText: string;
    };
    inputData: {
        label: string;
        toggleText: string;
        toggleJson: string;
        placeholder: string;
        formatGroupAria: string;
    };
    modelsPicker: {
        label: string;
        required: string;
        addModel: string;
        removeModelAria: string;
        noModels: string;
        noOllamaModels: string;
        refreshOllama: string;
        refreshingOllama: string;
        refreshOllamaAria: string;
        unconfigured: string;
        loading: string;
        catalogError: string;
        retry: string;
        selectModelAria: string;
        addedTag: string;
        providerLabels: {
            ANTHROPIC: string;
            OPENAI: string;
            GEMINI: string;
            OLLAMA: string;
        };
    };
    cloneDialog: {
        title: string;
        description: string;
        nameLabel: string;
        copyOfPrefix: string;
        cancel: string;
        confirm: string;
    };
    discardDialog: {
        title: string;
        description: string;
        cancel: string;
        confirm: string;
    };
    results: {
        rerunAll: string;
        runAll: string;
        runRow: string;
        passedOf: string;
        failedCount: string;
        erroredCount: string;
        totalCost: string;
        triggeredBy: string;
        startedAt: string;
        loading: string;
        waitingForCells: string;
        modelListAria: string;
        notYetTested: string;
        notYetTestedHistoricalHint: string;
        retry: string;
        errorRefreshing: string;
        errorLoadingRun: string;
        errorLoadingCells: string;
        errorModelNotInConfig: string;
        errorDuplicateCell: string;
        errorCellNotTerminal: string;
        errorGeneric: string;
        providerLabels: {
            ANTHROPIC: string;
            OPENAI: string;
            GEMINI: string;
            OLLAMA: string;
        };
        runStatus: {
            PENDING: string;
            RUNNING: string;
            COMPLETED: string;
            ABORTED: string;
            FAILED: string;
        };
    };
    modelResult: {
        rerun: string;
        expand: string;
        collapse: string;
        statusLabels: {
            PENDING: string;
            RUNNING: string;
            PASSED: string;
            FAILED: string;
            ERRORED: string;
            SKIPPED: string;
        };
        unknownStatus: string;
        providerLabels: {
            ANTHROPIC: string;
            OPENAI: string;
            GEMINI: string;
            OLLAMA: string;
        };
        rawOutput: string;
        noRawOutput: string;
        metrics: string;
        statusAria: string;
        expandToggleAria: string;
        rerunAria: string;
        latencyAria: string;
        tokensAria: string;
        costAria: string;
        defaultFailureCode: string;
        unknownErrorCode: string;
    };
    judgeVerdict: {
        equivalent: string;
        notEquivalent: string;
        judgeLabel: string;
        defaultJudge: string;
        nullVerdict: string;
        judgeUnavailable: string;
    };
    diff: {
        expected: string;
        captured: string;
        missingKeys: string;
        extraKeys: string;
        diffPaths: string;
        noDiff: string;
        truncated: string;
    };
    history: {
        columns: {
            startedAt: string;
            status: string;
            passedOf: string;
            erroredCells: string;
            totalCost: string;
            triggeredBy: string;
        };
        empty: string;
        loadMore: string;
        loading: string;
        tableAria: string;
        rowAria: string;
        statusLabels: {
            PENDING: string;
            RUNNING: string;
            COMPLETED: string;
            FAILED: string;
        };
        kindLabels: {
            SCHEDULED: string;
            WEBHOOK: string;
        };
    };
    settings: {
        title: string;
        judgeSection: string;
        apiKeysSection: string;
        ollamaSection: string;
        judgeProviderLabel: string;
        judgeModelLabel: string;
        judgeModelCustomOption: string;
        judgeModelUseDropdown: string;
        judgeModelRequired: string;
        judgeModelPlaceholder: string;
        ollamaUrlLabel: string;
        ollamaUrlPlaceholder: string;
        anthropicKeyLabel: string;
        openaiKeyLabel: string;
        geminiKeyLabel: string;
        testKey: string;
        testingKey: string;
        testKeyAria: string;
        testOllama: string;
        testOllamaAria: string;
        testFailed: string;
        saveButton: string;
        saving: string;
        saved: string;
        loading: string;
        loadError: string;
        retry: string;
        keyStored: string;
        keyEditing: string;
        keyClear: string;
        keyClearAria: string;
        keyMarkedForClear: string;
        keyWillClearOnSave: string;
        replace: string;
        set: string;
        cancel: string;
        undo: string;
        keyHintEmpty: string;
        providerHint: string;
        providers: {
            anthropic: string;
            openai: string;
            gemini: string;
            ollamaLocal: string;
        };
        dash: string;
    };
    validation: {
        nameRequired: string;
        systemPromptRequired: string;
        userPromptRequired: string;
        modelsRequired: string;
        descriptionTooLong: string;
        inputDataTooLong: string;
        evalPromptRequiredAgent: string;
        expectedJsonRequired: string;
        expectedTextRequired: string;
        evalPromptRequired: string;
        invalidJson: string;
        outputSchemaObject: string;
        outputSchemaRequiredForNative: string;
        judgeModelRequired: string;
        judgeProviderRequired: string;
        scheduleCronRequired: string;
        scheduleCronInvalid: string;
        attachmentsTooMany: string;
    };
    notAuthorized: {
        heading: string;
        missingPermission: string;
    };
    runHeader: {
        triggeredBySystem: string;
    };
    errorBoundary: {
        heading: string;
        reset: string;
    };
    wizard: {
        title: string;
        subtitle: string;
        stepsNavAria: string;
        steps: {
            providers: string;
            firstEval: string;
            review: string;
        };
        back: string;
        next: string;
        applyAndRun: string;
        applying: string;
        readyBadge: string;
        needsKeyBadge: string;
        optionalTagLabel: string;
        optionalTagPlaceholder: string;
        templateLabel: string;
        templates: {
            exact: string;
            rubric: string;
            schema: string;
        };
        providerKeyPlaceholder: string;
        testConnection: string;
        testing: string;
        judgeSectionTitle: string;
        judgeProviderLabel: string;
        judgeModelLabel: string;
        evalNameLabel: string;
        evalSystemPromptLabel: string;
        evalUserPromptLabel: string;
        evalPromptLabel: string;
        evalExpectedJsonLabel: string;
        modelsLabel: string;
        reviewSettingsSaving: string;
        reviewSettingsReusing: string;
        reviewTestCaseTitle: string;
        reviewSuiteTag: string;
        reviewNoSuiteTag: string;
        reviewModelsCount: string;
        errors: {
            judgeModelRequired: string;
            nameRequired: string;
            promptsRequired: string;
            modelsRequired: string;
            expectedJsonInvalid: string;
            applyFailed: string;
        };
    };
    suites: {
        title: string;
        subtitle: string;
        tagInputLabel: string;
        tagInputPlaceholder: string;
        loadSummary: string;
        discoveredTags: string;
        noTags: string;
        loading: string;
        error: string;
        emptySummary: string;
        stats: {
            testCases: string;
            latestRuns: string;
        };
        columns: {
            model: string;
            cells: string;
            passRate: string;
            errorRate: string;
            avgLatency: string;
            totalCost: string;
        };
    };
    apiKeys: {
        title: string;
        subtitle: string;
        nameLabel: string;
        namePlaceholder: string;
        roleLabel: string;
        roles: {
            viewer: string;
            operator: string;
            admin: string;
        };
        scopesLabel: string;
        issueButton: string;
        issuing: string;
        oneTimeTitle: string;
        copy: string;
        copied: string;
        done: string;
        copyFailed: string;
        loading: string;
        loadError: string;
        empty: string;
        revoke: string;
        revoked: string;
        active: string;
        columns: {
            prefix: string;
            name: string;
            role: string;
            scopes: string;
            lastUsed: string;
            status: string;
            actions: string;
        };
        neverUsed: string;
    };
    copilot: {
        toggleButton: string;
        toggleAria: string;
        title: string;
        clear: string;
        close: string;
        closeAria: string;
        statusLoading: string;
        statusError: string;
        unconfigured: string;
        emptyHint: string;
        thinking: string;
        toolRunning: string;
        toolDone: string;
        inputLabel: string;
        inputPlaceholder: string;
        send: string;
        stop: string;
        errorFallback: string;
    };
};
/**
 * Register the evalSvc namespace bundle on the host's i18next instance.
 *
 * eval-svc-ui is a COMPONENT LIBRARY: it does NOT own / initialize an i18next
 * instance (`react-i18next` is a peerDependency). The host (`web/`) initializes
 * the singleton i18next via `initReactI18next` before first render; we attach
 * our namespace to whatever instance is passed (defaulting to the shared
 * `i18next` singleton that `react-i18next`'s `useTranslation` reads from).
 *
 * Idempotent + non-destructive: `addResourceBundle(lng, ns, res, deep=true,
 * overwrite=false)` deep-merges and never clobbers host-provided overrides, so
 * calling this on every provider mount is safe. Only the English bundle is
 * shipped here; the host supplies any additional locales for the `evalSvc`
 * namespace (mirroring how `web/` adds per-locale bundles for its own
 * namespaces).
 */
export declare function registerEvalSvcI18n(instance?: typeof i18next): void;
//# sourceMappingURL=index.d.ts.map