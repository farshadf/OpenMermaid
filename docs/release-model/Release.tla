---- MODULE Release ----
VARIABLES phase, approved, live, reviewed, rehearsed, evidence
vars == <<phase, approved, live, reviewed, rehearsed, evidence>>
Init == /\ phase = "Measure"
        /\ approved = FALSE /\ live = FALSE
        /\ reviewed = FALSE /\ rehearsed = FALSE /\ evidence = FALSE
Advance(a,b) == /\ phase = a /\ phase' = b
                /\ UNCHANGED <<approved,live,reviewed,rehearsed,evidence>>
Baseline == Advance("Measure","Build")
Candidate == Advance("Build","Off")
Rehearse == /\ phase = "Off" /\ phase' = "Ready"
            /\ rehearsed' = TRUE /\ UNCHANGED <<approved,live,reviewed,evidence>>
Approve == /\ phase = "Ready" /\ phase' = "Authorized"
           /\ approved' = TRUE /\ UNCHANGED <<live,reviewed,rehearsed,evidence>>
Launch == /\ phase = "Authorized" /\ phase' = "Observe"
          /\ live' = TRUE /\ UNCHANGED <<approved,reviewed,rehearsed,evidence>>
Collect == /\ phase = "Observe" /\ phase' = "Compare"
           /\ evidence' = TRUE /\ UNCHANGED <<approved,live,reviewed,rehearsed>>
Review == /\ phase = "Compare" /\ phase' = "Keep"
          /\ reviewed' = TRUE /\ UNCHANGED <<approved,live,rehearsed,evidence>>
Rollback == /\ phase \in {"Observe","Compare","Keep","Authorized","Ready"}
            /\ evidence' = FALSE
            /\ phase' = "Off" /\ live' = FALSE /\ approved' = FALSE
            /\ reviewed' = FALSE /\ rehearsed' = FALSE
Hold == /\ phase \in {"Off","Ready","Observe","Keep"} /\ UNCHANGED vars
Next == Baseline \/ Candidate \/ Rehearse \/ Approve \/ Launch \/ Collect \/ Review \/ Rollback \/ Hold
LiveOnlyWithApproval == live => approved /\ rehearsed
OffIsClean == phase = "Off" => ~approved /\ ~live /\ ~rehearsed /\ ~reviewed /\ ~evidence
ReviewRequiresTraffic == reviewed => live /\ approved /\ evidence
NoEarlyActivation == live <=> phase \in {"Observe","Compare","Keep"}
====
