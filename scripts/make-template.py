"""Creates template/Folio-template.xlsx with made-up sample data. Needs: pip install openpyxl"""
import sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

year = int(sys.argv[1]) if len(sys.argv) > 1 else 2027
y = str(year)
areas = ["Health", "Friends and family", "Learning", "Creative", "Work", "Home and money"]
focus = [["Main focus", "Steady", "Steady", "Light"], ["Steady", "Steady", "Main focus", "Main focus"],
         ["Main focus", "Steady", "Light", "Steady"], ["Light", "Main focus", "Steady", "Steady"],
         ["Steady", "Main focus", "Main focus", "Light"], ["Light", "Light", "Steady", "Main focus"]]
goal = ["Three walks a week", "One catch-up a month", "Finish one short course", "One finished piece",
        "Launch the pilot", "One small repair a month"]
tabs = {
    "Start here": (["Folio", "How to use this workbook"], [
        ["Entries", "Tasks, bookings and deadlines. Date as YYYY-MM-DD, time as HH:MM. Leave Time empty for all-day items."],
        ["Calendar", "Trips, exhibitions and bank holidays. For bank holidays, use Status Confirmed and an ID that starts with bank-."],
        ["Schedule", "The weekday routine. {meal} and {activity} are filled in from the Routines tab."],
        ["AI instructions", "Read current rows first. Add suggestions to Proposals with Status Pending. Change live rows only when explicitly asked. Never reuse an ID."],
        ["Sync rules", "Keep tab names and headers. Every new row needs its own ID."]], [18, 100]),
    "Quarter": (["Quarter", "Area", "Focus", "Priority", "ID"],
        [[f"Q{q+1}", a, focus[i][q], goal[i], f"goal-{i}-{q}"] for q in range(4) for i, a in enumerate(areas)], [10, 22, 14, 50, 12]),
    "Entries": (["Date", "Time", "Type", "Title", "Done", "Moves", "ID"], [
        [f"{y}-01-05", "", "Task", "Plan the week", False, 0, "sample-1"],
        [f"{y}-01-05", "13:00", "Task", "Call the library", False, 0, "sample-2"],
        [f"{y}-01-05", "", "Task", "Order printer paper", True, 0, "sample-3"],
        [f"{y}-01-08", "18:30", "Event", "Dinner with Sam", False, 0, "sample-4"],
        [f"{y}-01-12", "", "Deadline", "Course sign-up closes", False, 0, "sample-5"],
        [f"{y} Q1", "", "Priority", "Fix the squeaky door", False, 0, "sample-6"]], [14, 10, 12, 60, 10, 10, 30]),
    "Calendar": (["Start", "End", "Title", "Status", "Type", "ID"], [
        [f"{y}-01-01", f"{y}-01-01", "New Year's Day", "Confirmed", "Holiday", f"bank-{y}-01-01"],
        [f"{y}-01-16", f"{y}-01-17", "Weekend by the sea", "Booked", "Trip or visit", "date-1"],
        [f"{y}-01-20", f"{y}-03-30", "Printmaking show", "Planned", "Exhibition", "date-2"]], [14, 14, 50, 12, 16, 20]),
    "Day modes": (["Date", "Mode", "Routine changes"], [], [14, 14, 60]),
    "Routines": (["Day", "Meal", "Activity"], [
        ["Monday", "Batch meal", "Reading"], ["Tuesday", "Quick meal", "Course"], ["Wednesday", "Batch meal", "Sketching"],
        ["Thursday", "Eat out", "Friends"], ["Friday", "Takeaway", "Film night"], ["Saturday", "Cook for fun", "Chores, then a day out"],
        ["Sunday", "Batch cook", "Rest and plan the week"]], [14, 24, 40]),
    "Schedule": (["Start", "Weekday routine"], [
        ["07:00", "Stretch · 10 min"], ["07:30", "Breakfast"], ["08:30", "Leave"], ["18:30", "{meal}"],
        ["19:30", "{activity}"], ["22:00", "Read"], ["22:30", "Sleep"]], [10, 50]),
    "Proposals": (["Date", "Time", "Type", "Title", "Reason", "Status", "Source", "ID", "Existing ID"],
        [[f"{y}-01-07", "", "Task", "Book train tickets", "Trip on 16 January", "Pending", "Sample", "prop-1", ""]],
        [14, 10, 12, 50, 40, 12, 16, 20, 30]),
    "Change log": (["Date", "Source", "Change", "Record ID"], [], [26, 12, 40, 30]),
}
wb = Workbook(); wb.remove(wb.active)
for name, (head, rows, widths) in tabs.items():
    ws = wb.create_sheet(name)
    for r in [head, *rows]:
        ws.append(r)
    for i, w in enumerate(widths):
        col = ws.cell(1, i + 1).column_letter
        ws.column_dimensions[col].width = w
        ws.cell(1, i + 1).font = Font(bold=True, color="FFFFFF"); ws.cell(1, i + 1).fill = PatternFill("solid", fgColor="174E43")
    ws.freeze_panes = "A2"
    last = 500
    # Dates and times stay as text, so Sheets doesn't turn them into numbers.
    for i, h in enumerate(head):
        if h in ("Date", "Start", "End", "Time", "Routine changes"):
            for r in range(2, last + 1):
                ws.cell(r, i + 1).number_format = "@"
        ws.cell(1, i + 1).alignment = Alignment(vertical="center")
    lists = {"Type": "Task,Event,Deadline,Holiday,Priority" if name == "Entries" else "Task,Event,Deadline,Holiday" if name == "Proposals" else None,
             "Mode": "Usual,Late home,Hard day,Travel,Restart", "Focus": "Main focus,Steady,Light",
             "Status": "Pending,Applied,Rejected" if name == "Proposals" else "Idea,Planned,Booked,Confirmed,Cancelled"}
    for i, h in enumerate(head):
        if lists.get(h):
            dv = DataValidation(type="list", formula1=f'"{lists[h]}"', allow_blank=True)
            ws.add_data_validation(dv); c = ws.cell(1, i + 1).column_letter; dv.add(f"{c}2:{c}{last}")
out = Path(__file__).resolve().parent.parent / "template" / "Folio-template.xlsx"
wb.save(out); print("Saved", out)
