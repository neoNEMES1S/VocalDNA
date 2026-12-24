"""Isolated smoke test. Run via scripts/verify-stack.sh only."""
import secrets
import time

import httpx
import psycopg

from services.tasks import sweep


def check():
    with httpx.Client(base_url="http://api:8080/v1",timeout=10) as client:
        for _ in range(40):
            try:
                if client.get("/me/reports").status_code==401:
                    break
            except httpx.TransportError:
                pass
            time.sleep(.5)
        def auth():
            data={"handle":secrets.token_hex(6),"password":secrets.token_urlsafe(24)}
            new=client.post("/accounts",json=data)
            assert new.status_code==201,new.status_code
            first={"Authorization":"Bearer "+new.json()["token"]}
            assert client.delete("/session",headers=first).status_code==204
            assert client.get("/me/reports",headers=first).status_code==401
            return {"Authorization":"Bearer "+client.post("/login",json=data).json()["token"]}

        a,b=auth(),auth()
        def consent(purpose,granted=True):
            return client.post("/consents",headers=a,json={"purpose":purpose,"version":"review-v1",
                               "granted":granted}).json()["consent_id"]

        with psycopg.connect() as db:
            assert db.execute("SELECT extname FROM pg_extension WHERE extname='vector'").fetchone()
        body={"consent_id":consent("analysis"),"mode":"speaking","duration_s":15,"pitch_hz":[220.0]*747}
        headers={**a,"Idempotency-Key":"once"}
        assert client.post("/analyses",json=body,headers={**b,"Idempotency-Key":"once"}).status_code==403
        key=client.post("/analyses",json=body,headers=headers).json()["job_id"]
        assert client.post("/analyses",json=body,headers=headers).json()["job_id"]==key
        url="/analyses/"+key
        assert client.get(url,headers=b).status_code==404
        for _ in range(80):
            result=client.get(url,headers=a).json()
            if result.get("status")=="completed":
                break
            time.sleep(.25)
        assert result["result"]["f0_median_hz"]==220
        with psycopg.connect() as db:
            assert db.execute("SELECT payload FROM jobs WHERE id=%s",(key,)).fetchone()==(None,)
        assert client.delete(url,headers=a).status_code==204
        assert client.get(url,headers=a).json()["status"]=="canceled"
        with psycopg.connect() as db:
            db.execute("UPDATE jobs SET expires_at=now() WHERE id=%s",(key,))
        sweep()
        assert client.get(url,headers=a).status_code==404
        consent("analysis",False)
        assert client.post("/analyses",json=body,headers=headers).status_code==403
        print("PASS pgvector, auth, worker, idempotency, payload erasure, cancel, expiry and consent")
        summary={"mode":"speaking","median_hz":220,"low_hz":150,"high_hz":250,
                 "consent_id":consent("history")}
        path="/me/reports"
        saved=client.post(path,json=summary,headers=a).json()["id"]
        assert client.delete(path+"/"+saved,headers=b).status_code==404
        assert client.get(path,headers=b).json()["reports"]==[]
        assert client.get("/me/export",headers=a).json()["reports"][0]["median_hz"]==220
        links=path+"/"+saved+"/shares"
        approval={"version":"link-v1","granted":True}
        assert client.post(links,json=approval,headers=b).status_code==404
        assert client.post(links,json={**approval,"granted":False},headers=a).status_code==403
        token=client.post(links,json=approval,headers=a).json()["key"]
        assert client.delete(links,headers=b).status_code==204
        shared=client.post("/shared",json={"key":token})
        assert set(shared.json())=={"median_hz","low_hz","high_hz","mode"}
        assert client.delete(links,headers=a).status_code==204
        assert client.post("/shared",json={"key":token}).status_code==404
        second=client.post(links,json=approval,headers=a).json()["key"]
        with psycopg.connect() as db:
            db.execute("UPDATE shared_summaries SET expires_at=now() WHERE summary_id=%s",(saved,))
        assert client.post("/shared",json={"key":second}).status_code==404
        print("PASS share scope, explicit approval, cross-account denial, revocation and expiry")
        assert client.delete(path+"/"+saved,headers=a).status_code==204
        assert client.post(path,json=summary,headers=a).status_code==201
        consent("history",False)
        assert client.get(path,headers=a).json()["reports"]==[]
        assert client.delete("/me",headers=a).status_code==204
        assert client.delete("/me",headers=b).status_code==204
        assert client.get(path,headers=a).status_code==401
        with psycopg.connect() as db:
            for table in ("accounts","sessions","grants","jobs","summaries","shared_summaries"):
                assert db.execute("SELECT count(*) FROM "+table).fetchone()[0]==0
        print("PASS private history, isolation, export, withdrawal, account deletion")


if __name__=="__main__":
    check()
