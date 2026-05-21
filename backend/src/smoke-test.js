const BASE_URL = 'http://localhost:3000';

const runTests = async () => {
    try {
        console.log('=== STARTING BACKEND SMOKE TESTS ===');

        // Test 1: GET /employees (Initial check)
        console.log('\n--- Test 1: GET /employees (Initial) ---');
        const empGetRes1 = await fetch(`${BASE_URL}/employees`);
        const empGetData1 = await empGetRes1.json();
        console.log('Status:', empGetRes1.status);
        console.log('Count:', empGetData1.count);

        // Test 2: POST /employees
        console.log('\n--- Test 2: POST /employees (Create Employee) ---');
        const empEmail = `test_${Date.now()}@example.com`;
        const empPostRes = await fetch(`${BASE_URL}/employees`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Smoke Test Employee',
                email: empEmail
            })
        });
        const empPostData = await empPostRes.json();
        console.log('Status:', empPostRes.status);
        console.log('Result:', empPostData);
        if (empPostRes.status !== 201) throw new Error('Failed to create employee');
        const employeeId = empPostData.employee.id;

        // Test 3: GET /teams (Initial check)
        console.log('\n--- Test 3: GET /teams (Initial) ---');
        const teamGetRes1 = await fetch(`${BASE_URL}/teams`);
        const teamGetData1 = await teamGetRes1.json();
        console.log('Status:', teamGetRes1.status);
        console.log('Count:', teamGetData1.count);

        // Test 4: POST /teams
        console.log('\n--- Test 4: POST /teams (Create Team) ---');
        const teamPostRes = await fetch(`${BASE_URL}/teams`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                team_name: `Smoke Test Team ${Date.now()}`
            })
        });
        const teamPostData = await teamPostRes.json();
        console.log('Status:', teamPostRes.status);
        console.log('Result:', teamPostData);
        if (teamPostRes.status !== 201) throw new Error('Failed to create team');
        const teamId = teamPostData.team.id;

        // Test 5: POST /teams/:teamId/employees/:employeeId (Mapping)
        console.log(`\n--- Test 5: POST /teams/${teamId}/employees/${employeeId} (Map Employee to Team) ---`);
        const mapRes = await fetch(`${BASE_URL}/teams/${teamId}/employees/${employeeId}`, {
            method: 'POST'
        });
        const mapData = await mapRes.json();
        console.log('Status:', mapRes.status);
        console.log('Result:', mapData);
        if (mapRes.status !== 201) throw new Error('Failed to map employee to team');

        // Test 6: GET /teams/:teamId/employees (Employees of team)
        console.log(`\n--- Test 6: GET /teams/${teamId}/employees (Get Employees of Team) ---`);
        const teamEmpsRes = await fetch(`${BASE_URL}/teams/${teamId}/employees`);
        const teamEmpsData = await teamEmpsRes.json();
        console.log('Status:', teamEmpsRes.status);
        console.log('Result Employees Count:', teamEmpsData.count);
        console.log('Result Employees:', teamEmpsData.employees);
        if (teamEmpsRes.status !== 200) throw new Error('Failed to get employees by team');

        // Test 7: GET /employees/:employeeId/teams (Teams of employee)
        console.log(`\n--- Test 7: GET /employees/${employeeId}/teams (Get Teams of Employee) ---`);
        const empTeamsRes = await fetch(`${BASE_URL}/employees/${employeeId}/teams`);
        const empTeamsData = await empTeamsRes.json();
        console.log('Status:', empTeamsRes.status);
        console.log('Result Teams Count:', empTeamsData.count);
        console.log('Result Teams:', empTeamsData.teams);
        if (empTeamsRes.status !== 200) throw new Error('Failed to get teams by employee');

        // Test 8: POST /upload-report (Multipart File Upload)
        console.log('\n--- Test 8: POST /upload-report (Upload File) ---');
        const formData = new FormData();
        const fileContent = "This is a smoke test report content.";
        // Create Blob representing file content
        const fileBlob = new Blob([fileContent], { type: 'text/plain' });
        formData.append('file', fileBlob, 'smoke_test_report.txt');
        formData.append('team_id', teamId.toString());
        formData.append('uploaded_by', employeeId.toString());

        const uploadRes = await fetch(`${BASE_URL}/upload-report`, {
            method: 'POST',
            body: formData // Node fetch handles boundary creation automatically with FormData
        });
        const uploadData = await uploadRes.json();
        console.log('Status:', uploadRes.status);
        console.log('Result:', uploadData);
        if (uploadRes.status !== 201) throw new Error('Failed to upload report');

        // Test 9: GET /reports
        console.log('\n--- Test 9: GET /reports (Get All Reports) ---');
        const reportsRes = await fetch(`${BASE_URL}/reports`);
        const reportsData = await reportsRes.json();
        console.log('Status:', reportsRes.status);
        console.log('Count:', reportsData.count);
        console.log('First report details:', reportsData.reports[0]);
        if (reportsRes.status !== 200) throw new Error('Failed to get all reports');

        // Test 10: GET /teams/:teamId/reports
        console.log(`\n--- Test 10: GET /teams/${teamId}/reports (Get Reports of Team) ---`);
        const teamReportsRes = await fetch(`${BASE_URL}/teams/${teamId}/reports`);
        const teamReportsData = await teamReportsRes.json();
        console.log('Status:', teamReportsRes.status);
        console.log('Count:', teamReportsData.count);
        console.log('Reports list:', teamReportsData.reports);
        if (teamReportsRes.status !== 200) throw new Error('Failed to get reports by team');

        console.log('\n=== ALL SMOKE TESTS COMPLETED SUCCESSFULLY! ===');
        setTimeout(() => {
            process.exit(0);
        }, 500);
    } catch (error) {
        console.error('\n!!! SMOKE TEST FAILED !!!', error.message);
        setTimeout(() => {
            process.exit(1);
        }, 500);
    }
};

runTests();
