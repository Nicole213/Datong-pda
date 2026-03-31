(function(window) {
    const PLANS_KEY = 'pdaInventoryPlans';
    const VISIBLE_STATUSES = ['待执行', '执行中', '已暂停'];
    const VALID_SCOPES = ['全仓库', '指定库区', '指定库位', '指定物料', '指定容器'];
    const DEFAULT_PLANS = [
        {
            id: 'PD-2024-101',
            planNo: 'PD-2024-101',
            scope: '指定库区',
            status: '待执行',
            owner: '李四',
            plannedTime: '2026-04-02 09:00',
            selectedPort: '',
            ports: [
                { code: '盘点口1', availableMaterialCount: 6 },
                { code: '盘点口2', availableMaterialCount: 0 },
                { code: '盘点口3', availableMaterialCount: 3 }
            ]
        },
        {
            id: 'PD-2024-102',
            planNo: 'PD-2024-102',
            scope: '全仓库',
            status: '执行中',
            owner: '王强',
            plannedTime: '2026-04-02 10:30',
            selectedPort: '盘点口2',
            ports: [
                { code: '盘点口1', availableMaterialCount: 2 },
                { code: '盘点口2', availableMaterialCount: 4 },
                { code: '盘点口3', availableMaterialCount: 0 }
            ]
        },
        {
            id: 'PD-2024-103',
            planNo: 'PD-2024-103',
            scope: '指定容器',
            status: '已暂停',
            owner: '赵敏',
            plannedTime: '2026-04-02 13:30',
            selectedPort: '盘点口3',
            ports: [
                { code: '盘点口1', availableMaterialCount: 0 },
                { code: '盘点口2', availableMaterialCount: 2 },
                { code: '盘点口3', availableMaterialCount: 5 }
            ]
        },
        {
            id: 'PD-2024-104',
            planNo: 'PD-2024-104',
            scope: '指定库位',
            status: '待执行',
            owner: '张三',
            plannedTime: '2026-04-02 15:00',
            selectedPort: '',
            ports: [
                { code: '盘点口1', availableMaterialCount: 0 },
                { code: '盘点口2', availableMaterialCount: 3 },
                { code: '盘点口3', availableMaterialCount: 1 }
            ]
        },
        {
            id: 'PD-2024-105',
            planNo: 'PD-2024-105',
            scope: '指定物料',
            status: '已暂停',
            owner: '周洁',
            plannedTime: '2026-04-02 16:20',
            selectedPort: '盘点口1',
            ports: [
                { code: '盘点口1', availableMaterialCount: 2 },
                { code: '盘点口2', availableMaterialCount: 0 },
                { code: '盘点口3', availableMaterialCount: 2 }
            ]
        },
        {
            id: 'PD-2024-099',
            planNo: 'PD-2024-099',
            scope: '全仓库',
            status: '已完成',
            owner: '陈涛',
            plannedTime: '2026-03-28 15:00',
            selectedPort: '盘点口1',
            ports: [
                { code: '盘点口1', availableMaterialCount: 0 },
                { code: '盘点口2', availableMaterialCount: 0 }
            ]
        }
    ];
    const DEFAULT_PLAN_MAP = DEFAULT_PLANS.reduce(function(result, plan) {
        result[plan.id] = plan;
        return result;
    }, {});

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function normalizePorts(ports, fallbackPorts) {
        const fallbackList = Array.isArray(fallbackPorts) ? fallbackPorts : [];
        if (!Array.isArray(ports) || !ports.length) {
            return clone(fallbackList);
        }

        return ports.map(function(port, index) {
            const fallback = fallbackList.find(function(item) {
                return item.code === port.code;
            }) || fallbackList[index] || {};

            return {
                code: port.code || fallback.code || ('盘点口' + (index + 1)),
                availableMaterialCount: typeof port.availableMaterialCount === 'number'
                    ? port.availableMaterialCount
                    : (typeof fallback.availableMaterialCount === 'number' ? fallback.availableMaterialCount : 0)
            };
        });
    }

    function normalizeScope(scope, fallbackScope) {
        if (VALID_SCOPES.includes(scope)) {
            return scope;
        }
        if (VALID_SCOPES.includes(fallbackScope)) {
            return fallbackScope;
        }
        return '全仓库';
    }

    function normalizePlan(plan) {
        const fallback = DEFAULT_PLAN_MAP[plan.id] || {};
        return {
            id: plan.id || fallback.id || '',
            planNo: plan.planNo || fallback.planNo || '',
            scope: normalizeScope(plan.scope, fallback.scope),
            status: plan.status || fallback.status || '待执行',
            owner: plan.owner || fallback.owner || '',
            plannedTime: plan.plannedTime || fallback.plannedTime || '',
            selectedPort: typeof plan.selectedPort === 'string' ? plan.selectedPort : (fallback.selectedPort || ''),
            ports: normalizePorts(plan.ports, fallback.ports)
        };
    }

    function normalizePlans(plans) {
        const sourcePlans = Array.isArray(plans) ? plans : [];
        const normalizedPlans = DEFAULT_PLANS.map(function(defaultPlan) {
            const storedPlan = sourcePlans.find(function(item) {
                return item.id === defaultPlan.id;
            });
            return normalizePlan(storedPlan || defaultPlan);
        });

        sourcePlans.forEach(function(plan) {
            if (!DEFAULT_PLAN_MAP[plan.id]) {
                normalizedPlans.push(normalizePlan(plan));
            }
        });

        let activePlanFound = false;

        return normalizedPlans.map(function(plan) {
            const normalized = clone(plan);
            if (normalized.status === '执行中') {
                if (activePlanFound) {
                    normalized.status = '已暂停';
                } else {
                    activePlanFound = true;
                }
            }
            return normalized;
        });
    }

    function getStoredPlans() {
        const raw = sessionStorage.getItem(PLANS_KEY);
        if (!raw) {
            sessionStorage.setItem(PLANS_KEY, JSON.stringify(DEFAULT_PLANS));
            return clone(DEFAULT_PLANS);
        }

        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                const normalized = normalizePlans(parsed);
                if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
                    sessionStorage.setItem(PLANS_KEY, JSON.stringify(normalized));
                }
                return normalized;
            }
        } catch (error) {
            // ignore invalid cache and fall back to defaults
        }

        sessionStorage.setItem(PLANS_KEY, JSON.stringify(DEFAULT_PLANS));
        return clone(DEFAULT_PLANS);
    }

    function savePlans(plans) {
        const normalized = normalizePlans(plans);
        sessionStorage.setItem(PLANS_KEY, JSON.stringify(normalized));
        return clone(normalized);
    }

    function getPlanById(planId) {
        const plan = getStoredPlans().find(function(item) {
            return item.id === planId;
        });
        return plan ? clone(plan) : null;
    }

    function getActivePlan() {
        const activePlan = getStoredPlans().find(function(plan) {
            return plan.status === '执行中';
        });
        return activePlan ? clone(activePlan) : null;
    }

    function getPortOption(plan, portCode) {
        return (plan.ports || []).find(function(port) {
            return port.code === portCode;
        }) || null;
    }

    function updatePlan(planId, updater) {
        const plans = getStoredPlans();
        const planIndex = plans.findIndex(function(plan) {
            return plan.id === planId;
        });

        if (planIndex === -1) {
            return null;
        }

        const currentPlan = clone(plans[planIndex]);
        const nextPlan = typeof updater === 'function'
            ? updater(currentPlan)
            : Object.assign({}, currentPlan, updater);

        plans[planIndex] = normalizePlan(nextPlan);
        savePlans(plans);
        return clone(plans[planIndex]);
    }

    function hasOtherActivePlan(planId) {
        return getStoredPlans().some(function(plan) {
            return plan.status === '执行中' && plan.id !== planId;
        });
    }

    window.PDAInventoryStore = {
        getAllPlans: function() {
            return getStoredPlans().map(clone);
        },
        getVisiblePlans: function() {
            return getStoredPlans().filter(function(plan) {
                return VISIBLE_STATUSES.includes(plan.status);
            }).map(clone);
        },
        getPlanById: getPlanById,
        getActivePlan: getActivePlan,
        canActivatePlan: function(planId) {
            return !hasOtherActivePlan(planId);
        },
        startPlan: function(planId, portCode) {
            const plans = getStoredPlans();
            const activePlan = plans.find(function(plan) {
                return plan.status === '执行中' && plan.id !== planId;
            });
            if (activePlan) {
                return { ok: false, reason: 'another-active', activePlan: clone(activePlan) };
            }

            const planIndex = plans.findIndex(function(plan) {
                return plan.id === planId;
            });
            if (planIndex === -1) {
                return { ok: false, reason: 'not-found' };
            }

            const targetPlan = plans[planIndex];
            if (targetPlan.status !== '待执行') {
                return { ok: false, reason: 'invalid-status', plan: clone(targetPlan) };
            }

            const port = getPortOption(targetPlan, portCode);
            if (!port) {
                return { ok: false, reason: 'port-not-found' };
            }
            if (port.availableMaterialCount <= 0) {
                return { ok: false, reason: 'empty-port', port: clone(port) };
            }

            targetPlan.status = '执行中';
            targetPlan.selectedPort = portCode;
            savePlans(plans);
            return { ok: true, plan: getPlanById(planId) };
        },
        changePlanPort: function(planId, portCode) {
            const plans = getStoredPlans();
            const planIndex = plans.findIndex(function(plan) {
                return plan.id === planId;
            });
            if (planIndex === -1) {
                return { ok: false, reason: 'not-found' };
            }

            const targetPlan = plans[planIndex];
            if (targetPlan.status !== '执行中') {
                return { ok: false, reason: 'invalid-status', plan: clone(targetPlan) };
            }

            const port = getPortOption(targetPlan, portCode);
            if (!port) {
                return { ok: false, reason: 'port-not-found' };
            }
            if (port.availableMaterialCount <= 0) {
                return { ok: false, reason: 'empty-port', port: clone(port) };
            }

            targetPlan.selectedPort = portCode;
            savePlans(plans);
            return { ok: true, plan: getPlanById(planId) };
        },
        pausePlan: function(planId) {
            const updatedPlan = updatePlan(planId, function(plan) {
                if (plan.status !== '执行中') {
                    return plan;
                }
                plan.status = '已暂停';
                return plan;
            });
            if (!updatedPlan || updatedPlan.status !== '已暂停') {
                return { ok: false, reason: 'invalid-status' };
            }
            return { ok: true, plan: updatedPlan };
        },
        resumePlan: function(planId) {
            const activePlan = getActivePlan();
            if (activePlan && activePlan.id !== planId) {
                return { ok: false, reason: 'another-active', activePlan: activePlan };
            }

            const plans = getStoredPlans();
            const planIndex = plans.findIndex(function(plan) {
                return plan.id === planId;
            });
            if (planIndex === -1) {
                return { ok: false, reason: 'not-found' };
            }

            const targetPlan = plans[planIndex];
            if (targetPlan.status !== '已暂停') {
                return { ok: false, reason: 'invalid-status', plan: clone(targetPlan) };
            }
            if (!targetPlan.selectedPort) {
                return { ok: false, reason: 'missing-port' };
            }

            targetPlan.status = '执行中';
            savePlans(plans);
            return { ok: true, plan: getPlanById(planId) };
        },
        getPortAvailabilityText: function(planId, portCode) {
            const plan = getPlanById(planId);
            if (!plan) {
                return '';
            }
            const port = getPortOption(plan, portCode);
            if (!port) {
                return '';
            }
            if (port.availableMaterialCount <= 0) {
                return '该盘点计划在' + port.code + '没有对应的可盘点物料，请选择其他盘点口。';
            }
            return port.code + '当前有' + port.availableMaterialCount + '个可盘点物料。';
        },
        resetPlans: function() {
            savePlans(clone(DEFAULT_PLANS));
        }
    };
})(window);