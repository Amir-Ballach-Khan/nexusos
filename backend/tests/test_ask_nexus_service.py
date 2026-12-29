from app.services.ask_nexus_service import _compact_authorized_context, provider_status


def test_provider_status_does_not_expose_api_key(monkeypatch):
    monkeypatch.setenv("NEXUS_AI_API_KEY", "test-secret")
    monkeypatch.setenv("NEXUS_AI_MODEL", "test-model")
    result = provider_status()
    assert result["configured"] is True
    assert result["model"] == "test-model"
    assert "api_key" not in result
    assert "test-secret" not in str(result)


def test_provider_status_is_unconfigured_without_key(monkeypatch):
    monkeypatch.delenv("NEXUS_AI_API_KEY", raising=False)
    assert provider_status()["configured"] is False


def test_compact_context_only_keeps_approved_intelligence_sections():
    source = {
        "generated_at": "2026-12-26T10:00:00+00:00",
        "scope": "manager",
        "data_quality": {"source": "live"},
        "project_risk_radar": {"projects": []},
        "workforce_intelligence": {"people": []},
        "bottleneck_detection": {"records": []},
        "forecasting_engine": {"forecast_available": False},
        "what_if_simulator": {"simulation_available": False},
        "secret_internal_field": "must not be forwarded",
    }
    result = _compact_authorized_context(source)
    assert "secret_internal_field" not in result
    assert result["scope"] == "manager"
