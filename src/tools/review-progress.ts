import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { TodoistApi } from '@doist/todoist-api-typescript'

export function registerReviewProgress(server: McpServer, api: TodoistApi) {
    server.tool('todoist_review_progress', 'Review current work and provide English suggestions for task management (ideas only, not actual changes)', {
        work_description: {
            type: 'string',
            description: 'Brief description of what work was done'
        },
        session_type: {
            type: 'string',
            description: 'Type of work session (e.g., \'deep_work\', \'planning\', \'review\', \'quick_tasks\')'
        }
    }, async (args) => {
        // Get current tasks to analyze
        const tasks = await api.getTasks()
        
        // Analyze task patterns
        const suggestions = []
        
        // Check for stale high-priority tasks
        const stalePriorityTasks = tasks.filter(t => 
            t.priority && t.priority >= 3 && 
            t.createdAt && new Date(t.createdAt) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        )
        
        if (stalePriorityTasks.length > 0) {
            suggestions.push(`📌 Consider reviewing ${stalePriorityTasks.length} high-priority tasks that have been open for over a week`)
        }

        // Check for tasks without due dates
        const undatedTasks = tasks.filter(t => !t.due && t.priority && t.priority >= 2)
        if (undatedTasks.length > 0) {
            suggestions.push(`📅 You might want to add due dates to ${undatedTasks.length} important tasks`)
        }

        // Session-specific suggestions
        if (args.session_type === 'deep_work' && args.work_description) {
            suggestions.push(`✅ If you completed deep work on "${args.work_description}", consider marking related tasks as complete`)
            suggestions.push(`🔄 You might want to create follow-up tasks for any discoveries or next steps`)
        } else if (args.session_type === 'planning') {
            suggestions.push(`📝 Planning sessions often reveal new tasks - consider adding any you identified`)
            suggestions.push(`🎯 Review task priorities based on your planning insights`)
        } else if (args.session_type === 'quick_tasks') {
            const lowPriorityCount = tasks.filter(t => !t.priority || t.priority === 1).length
            if (lowPriorityCount > 5) {
                suggestions.push(`🧹 Great time to tackle some of your ${lowPriorityCount} low-priority tasks`)
            }
        }

        // General suggestions based on task count
        if (tasks.length > 20) {
            suggestions.push(`📊 With ${tasks.length} active tasks, consider archiving or delegating some`)
        }
        
        if (tasks.filter(t => !t.labels || t.labels.length === 0).length > 10) {
            suggestions.push(`🏷️ Many tasks lack labels - organizing them might improve your workflow`)
        }

        const progressReview = `🔄 PROGRESS REVIEW${args.work_description ? ` (${args.work_description})` : ''}

${suggestions.length > 0 ? suggestions.join('\n\n') : '✨ Your task list looks well-organized!'}

💭 These are gentle suggestions - use your judgment about what makes sense for your workflow.
To create actual task suggestions, explicitly ask me to "suggest tasks" based on these ideas.`

        return [{ 
            type: 'text', 
            text: progressReview
        }]
    })
}