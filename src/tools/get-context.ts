import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { TodoistApi } from '@doist/todoist-api-typescript'

export function registerGetContext(server: McpServer, api: TodoistApi) {
    server.tool('todoist_get_context', 'Get high-level context about current tasks and projects (with a light touch to avoid overbiasing)', {
        focus_area: {
            type: 'string',
            description: 'Optional area to focus context on (e.g., \'work\', \'personal\', \'urgent\')'
        }
    }, async (args) => {
        // Get current tasks and projects
        const [tasks, projects] = await Promise.all([
            api.getTasks(),
            api.getProjects()
        ])

        // Filter tasks based on focus area if provided
        let relevantTasks = tasks
        if (args.focus_area) {
            if (args.focus_area === 'urgent') {
                relevantTasks = tasks.filter(t => t.priority && t.priority >= 3)
            } else if (args.focus_area === 'today') {
                relevantTasks = tasks.filter(t => t.due?.string?.includes('today'))
            } else {
                // Filter by label or project name containing focus area
                relevantTasks = tasks.filter(t => 
                    t.labels?.some(l => l.toLowerCase().includes(args.focus_area!.toLowerCase())) ||
                    projects.find(p => p.id === t.projectId)?.name.toLowerCase().includes(args.focus_area!.toLowerCase())
                )
            }
        }

        // Create a light context summary
        const projectSummary = projects
            .filter(p => p.name !== 'Inbox')
            .slice(0, 3)
            .map(p => p.name)
            .join(', ')

        const taskPriorities = {
            high: relevantTasks.filter(t => t.priority && t.priority >= 3).length,
            medium: relevantTasks.filter(t => t.priority === 2).length,
            low: relevantTasks.filter(t => !t.priority || t.priority === 1).length
        }

        const dueSoon = relevantTasks.filter(t => 
            t.due?.string && (
                t.due.string.includes('today') || 
                t.due.string.includes('tomorrow') ||
                t.due.string.includes('week')
            )
        ).length

        const contextSummary = `📊 LIGHT CONTEXT:
Currently tracking ${relevantTasks.length} active tasks${args.focus_area ? ` (filtered: ${args.focus_area})` : ''}.
Main projects: ${projectSummary || 'None specific'}
Priority distribution: ${taskPriorities.high} high, ${taskPriorities.medium} medium, ${taskPriorities.low} low
${dueSoon > 0 ? `${dueSoon} tasks due soon` : 'No immediate deadlines'}

💡 This is a gentle overview - interpret flexibly based on current needs.`

        return [{ 
            type: 'text', 
            text: contextSummary
        }]
    })
}