import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { TodoistApi } from '@doist/todoist-api-typescript'

export function registerRejectSuggestion(server: McpServer, api: TodoistApi) {
    server.tool('todoist_reject_suggestion', 'Reject and delete a task suggestion', {
        suggestion_id: {
            type: 'string',
            description: 'ID of the suggestion task to reject'
        }
    }, async (args) => {
        // Get the suggestion task
        const tasks = await api.getTasks()
        const suggestionTask = tasks.find(task => 
            task.id === args.suggestion_id && 
            task.labels?.includes('__suggestion__')
        )

        if (!suggestionTask) {
            throw new Error(`Could not find a suggestion with ID "${args.suggestion_id}"`)
        }

        const originalContent = suggestionTask.content.replace('📋 SUGGESTION: ', '')

        // Delete the suggestion task
        await api.deleteTask(suggestionTask.id)

        return [{ 
            type: 'text', 
            text: `Suggestion rejected and deleted: "${originalContent}"` 
        }]
    })
}