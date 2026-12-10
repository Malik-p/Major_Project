# Manual Testing Checklist

## Authentication
- Verify login with valid credentials.
- Verify rejection of invalid credentials.
- Verify that protected pages require authentication.

## Requirements Management
- Verify requirement creation and editing.
- Check whether editing creates a new requirement version.
- Verify search and filtering functionality.

## Change-Impact Analysis
- Modify the upload size constraint in REQ-006 from 5 MB to 2 MB.
- Run change-impact analysis.
- Verify affected source files and linked tasks.
- Check whether associated tests require revalidation.

## Project Health
- Verify that unresolved risks reduce the health score.
- Check whether requirement changes update dashboard indicators.

## Demo Workspace
- Verify one-click demo login.
- Verify that resetting the demo restores the original requirements.

## Test Status
Execution results are pending manual verification.
